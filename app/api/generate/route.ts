import { NextResponse } from 'next/server';
import { db } from '@/db';
import { nodes, edges, tags, nodeTags, manuals, manualTags } from '@/db/schema';
import { eq, like, or } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { randomUUID } from 'crypto';
import { getSession } from '@/lib/auth/session';
import { getCreditStatus, consumeCredit, isPremium } from '@/lib/credits';

export async function POST(req: Request) {
  try {
    const { query, outline } = await req.json();
    if (!query) return NextResponse.json({ error: 'Query is required' }, { status: 400 });

    // Získáme session - anonymous není pro generování povoleno
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Pro generování se musíte přihlásit' }, { status: 401 });
    }

    // Kontrola kreditů / premium / admin (admin a premium nemají limit)
    const isAdmin = !!session.isAdmin;
    const premium = isAdmin || await isPremium(session.id);
    if (!premium) {
      const credits = await getCreditStatus(session.id);
      if (!credits.hasCredits) {
        return NextResponse.json(
          { 
            error: 'Denní limit vyčerpán', 
            upgrade: true,
            message: 'Máte vyčerpaný denní limit 3 generování. Upgradujte na Premium pro neomezené generování.'
          }, 
          { status: 403 }
        );
      }
    }

    // ============================================================
    // 1. KNOWLEDGE RECALL: Prohledáme graf pro relevantní entity
    // ============================================================
    const relevantNodes = await db
      .select()
      .from(nodes)
      .where(
        or(
          like(nodes.name, `%${query}%`),
          like(nodes.content, `%${query}%`)
        )
      )
      .limit(5);

    let knowledgeContext = '';
    if (relevantNodes.length > 0) {
      knowledgeContext = `
EXISTUJÍCÍ ZNALOSTI Z VĚDOMOSTNÍ BÁZE (využij je, pokud souvisí s dotazem):
${relevantNodes.map((n) => `- [${n.type}] ${n.name}: ${n.content ? n.content.substring(0, 200) : 'bez obsahu'}`).join('\n')}
`;
    }

    const systemPrompt = `
You are "Memotron 3 Super", the ultimate intelligence behind "Návod na Vše" (The Universal Manual).
Your task is to create a professional, comprehensive, and beautifully structured user manual for any given input.

STRICT LOCALIZATION:
- ALL output MUST be in CZECH (Čeština).
- Use natural, professional Czech terminology.
- Translate all section headers, labels, and content into Czech.

CORE GUIDELINES:
- Tone: Balanced. Technical for tools/devices, witty/philosophical for abstract concepts.
- Format: Use rich Markdown. 
  - Use # for the main title.
  - Use ## for main sections.
  - Use ### for sub-sections.
  - Use bolding (**) and lists for readability.
  - Use Markdown tables for technical specifications.
- Depth: Provide actionable, detailed steps. Avoid generic advice.

${knowledgeContext}

${outline && Array.isArray(outline) && outline.length > 0 ? `
PŘEDPŘIPRAVENÁ OSNOVA (dodrž ji jako kostru manuálu — rozveď každý bod do detailu):
${outline.map((s, i) => `${i + 1}. ${s}`).join('\n')}
` : ''}

OUTPUT SCHEMA:
Return ONLY a JSON object with the following structure:
{
  "title": "Jasný a poutavý název manuálu v češtině",
  "content": {
    "overview": "Markdown string. Úvod a účel předmětu v češtině.",
    "quickStart": ["Markdown string. Krok 1...", "Markdown string. Krok 2..."],
    "details": "Markdown string. Podrobný návod. Používejte podnadpisy (###), odrážky a tabulky pro přehlednost.",
    "warnings": ["Markdown string. Varování nebo časté chyby..."],
    "troubleshooting": ["Markdown string. Problém: ... Řešení: ..."]
  },
  "tags": ["tag1", "tag2", "tag3"],
  "marketing": "Krátký, chytravý prodejní text (1-2 věty) v češtině.",
  "stats": "Zajímavý fakt nebo technická specifikace v češtině.",
  "entities": [
    {
      "name": "Název entity (např. Tužka)",
      "type": "TOOL | CONCEPT | PERSON | CATEGORY",
      "relation": "PART_OF | REQUIRES | RELATED_TO | CONTRADICTS"
    }
  ]
}

CRITICAL:
1. NO English in the output.
2. Ensure 'details' is extensive for PDF export.
3. Ensure Markdown is valid and not broken.
4. 'entities' pole definuje, jak tento manuál propojit s vědomostní bází.
`;

    const apiKey = process.env.OLLAMA_API_KEY;
    const model = process.env.LLM_MODEL || 'nemotron-3-super';

    if (!apiKey) {
      throw new Error('Missing OLLAMA_API_KEY in environment variables');
    }

    const response = await fetch('https://api.ollama.com/api/generate', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: model,
        prompt: `Query: ${query}`,
        system: systemPrompt,
        stream: false,
        format: 'json',
        // Omezíme délku výstupu, aby se generování vešlo do Ollama timeoutu (300s).
        // 4000 tokenů pokryje komplexní manuály, ale nezpůsobí timeout.
        num_predict: 4000,
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Ollama Cloud API error: ${response.status} - ${errorData}`);
    }

    const data = await response.json();
    const contentString = data.response;
    
    let parsed;
    try {
      parsed = JSON.parse(contentString);
    } catch (e) {
      console.error('JSON Parse Error. Raw response (prvních 500):', contentString.substring(0, 500));
      console.error('JSON Parse Error. Délka response:', contentString.length);
      throw new Error('AI returned invalid JSON format');
    }

    // Sanitizace: zajistíme, že povinné fieldy mají default hodnoty (AI je nemusí vždy vrátit)
    parsed = {
      title: parsed.title || 'Návod',
      content: parsed.content || { overview: '', quickStart: [], details: '', warnings: [], troubleshooting: [] },
      marketing: parsed.marketing || 'Návod vygenerovaný umělou inteligencí.',
      stats: parsed.stats || 'Vygenerováno na Návod na Vše.',
      tags: Array.isArray(parsed.tags) ? parsed.tags : [],
      entities: Array.isArray(parsed.entities) ? parsed.entities : [],
    };

    // Spotřebujeme kredit (pouze pro free, admin/premium ne)
    if (!premium) {
      await consumeCredit(session.id);
    }

    // ============================================================
    // 2. ULOŽENÍ DO GRAFU (nodes + edges)
    // ============================================================
    const nodeId = randomUUID();
    const metadata = JSON.stringify({
      marketing: parsed.marketing,
      stats: parsed.stats,
      userId: session.id,
      createdAt: new Date().toISOString(),
      author: session.username,
    });

    await db.insert(nodes).values({
      id: nodeId,
      type: 'MANUAL',
      name: parsed.title,
      content: JSON.stringify(parsed.content),
      metadata: metadata,
      isPublic: true,
      status: 'published',
      score: 0,
      viewCount: 0,
    });

    // Zpětná kompatibilita: uložíme i do manuals (pro likes/comments)
    const [insertedManual] = await db.insert(manuals).values({
      title: parsed.title,
      content: JSON.stringify(parsed.content),
      marketing: parsed.marketing,
      stats: parsed.stats,
      userId: session.id,
    }).returning();

    // ============================================================
    // 3. TAGY + ENTITY (vytvoření edges)
    // ============================================================
    if (parsed.tags && Array.isArray(parsed.tags)) {
      for (const tagName of parsed.tags) {
        let tag = await db.select().from(tags).where(eq(tags.name, tagName)).get();
        if (!tag) {
          const [newTag] = await db.insert(tags).values({ name: tagName }).returning();
          tag = newTag;
        }
        await db.insert(manualTags).values({
          manualId: insertedManual.id,
          tagId: tag.id,
        });
        await db.insert(nodeTags).values({
          nodeId: nodeId,
          tagId: tag.id,
        });
      }
    }

    // Vytvoření edges z entities
    if (parsed.entities && Array.isArray(parsed.entities)) {
      for (const entity of parsed.entities) {
        let targetNode = await db.select().from(nodes).where(eq(nodes.name, entity.name)).get();
        if (!targetNode) {
          const targetId = randomUUID();
          await db.insert(nodes).values({
            id: targetId,
            type: entity.type || 'CONCEPT',
            name: entity.name,
            content: null,
            metadata: JSON.stringify({ createdAt: new Date().toISOString() }),
            isPublic: true,
            status: 'published',
            score: 0,
            viewCount: 0,
          });
          targetNode = await db.select().from(nodes).where(eq(nodes.id, targetId)).get();
        }
        if (targetNode) {
          await db.insert(edges).values({
            id: randomUUID(),
            fromNodeId: nodeId,
            toNodeId: targetNode.id,
            relationType: entity.relation || 'RELATED_TO',
            weight: 1.0,
          });
        }
      }
    }

    // Zjistíme zbývající kredity
    const creditsAfter = !premium ? await getCreditStatus(session.id) : null;

    return NextResponse.json({
      ...parsed,
      id: insertedManual.id,
      nodeId,
      credits: creditsAfter,
    });
  } catch (error: any) {
    console.error('Generation Error:', error);
    return NextResponse.json({ 
      error: 'Failed to generate manual', 
      details: error.message 
    }, { status: 500 });
  }
}
