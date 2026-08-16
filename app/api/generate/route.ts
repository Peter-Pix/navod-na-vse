import { NextResponse } from 'next/server';
import { db, sqlite } from '@/db';
import { nodes, edges, tags, nodeTags } from '@/db/schema';
import { eq, like, or } from 'drizzle-orm';
import { randomUUID, createHash } from 'crypto';
import { getSession } from '@/lib/auth/session';
import { callOllama } from '@/lib/llm';
import { getCreditStatus, consumeCredit, isPremium } from '@/lib/credits';
import { getErrorMessage } from '@/lib/errors';

interface GeneratedManual {
  title: string;
  content: {
    overview: string;
    quickStart: string[];
    details: string;
    warnings: string[];
    troubleshooting: string[];
  };
  marketing: string;
  stats: string;
  tags: string[];
  entities: { name: string; type: string; relation: string }[];
}

interface RelevantNode {
  type: string;
  name: string;
  content: string | null;
}

// ============================================================
// RATE LIMITING — SQLite-backed per IP / per user
// ============================================================
const RATE_LIMIT_WINDOW_MS = 60_000; // 1 minuta
const RATE_LIMIT_MAX = 10; // 10 požadavků za minutu na IP

async function checkRateLimit(identifier: string): Promise<boolean> {
  const windowStart = Date.now() - RATE_LIMIT_WINDOW_MS;
  const key = `rate_limit:generate:${identifier}`;

  // Používáme SQLite jako jednoduchý rate-limit store (bez extra deps)
  try {
    sqlite.exec(`CREATE TABLE IF NOT EXISTS _rate_limits (key TEXT NOT NULL, ts INTEGER NOT NULL)`);
    sqlite.prepare(`DELETE FROM _rate_limits WHERE ts < ?`).run(windowStart);
    const row = sqlite.prepare(`SELECT COUNT(*) as c FROM _rate_limits WHERE key = ?`).get(key) as { c: number } | undefined;
    if ((row?.c ?? 0) >= RATE_LIMIT_MAX) return false;
    sqlite.prepare(`INSERT INTO _rate_limits (key, ts) VALUES (?, ?)`).run(key, Date.now());
    return true;
  } catch (e) {
    console.error('Rate limit check failed:', e);
    return true; // fail-open, neblokujeme kvůli chybě DB
  }
}

// Guest daily limit — 2 generování denně na IP (bez registrace)
const GUEST_DAILY_LIMIT = 2;

async function checkGuestLimit(identifier: string): Promise<boolean> {
  const today = new Date().toISOString().split('T')[0];
  const key = `guest:${identifier}:${today}`;
  try {
    sqlite.exec(`CREATE TABLE IF NOT EXISTS _guest_credits (key TEXT PRIMARY KEY, used INTEGER NOT NULL)`);
    const row = sqlite.prepare(`SELECT used FROM _guest_credits WHERE key = ?`).get(key) as { used: number } | undefined;
    return (row?.used ?? 0) < GUEST_DAILY_LIMIT;
  } catch (e) {
    console.error('Guest limit check failed:', e);
    return true; // fail-open
  }
}

async function consumeGuestCredit(identifier: string): Promise<void> {
  const today = new Date().toISOString().split('T')[0];
  const key = `guest:${identifier}:${today}`;
  try {
    sqlite.exec(`CREATE TABLE IF NOT EXISTS _guest_credits (key TEXT PRIMARY KEY, used INTEGER NOT NULL)`);
    sqlite.prepare(`INSERT INTO _guest_credits (key, used) VALUES (?, 1) ON CONFLICT(key) DO UPDATE SET used = used + 1`).run(key);
  } catch (e) {
    console.error('Guest credit consume failed:', e);
  }
}

function getRequestIdentifier(req: Request, session: { id: number } | null): string {
  const forwarded = req.headers.get('x-forwarded-for');
  const ip = forwarded?.split(',')[0]?.trim() || 'unknown';
  return session ? `user:${session.id}` : `ip:${ip}`;
}

// ============================================================
// CACHE — AI odpovědi pro identické dotazy (SHA-256 hash)
// ============================================================
function computeQueryHash(query: string, outline?: string[], model?: string): string {
  const payload = JSON.stringify({ query, outline: outline || [], model: model || 'default' });
  return createHash('sha256').update(payload).digest('hex');
}

async function getCachedResponse(hash: string): Promise<GeneratedManual | null> {
  try {
    sqlite.exec(`CREATE TABLE IF NOT EXISTS _ai_cache (hash TEXT PRIMARY KEY, payload TEXT NOT NULL, created_at INTEGER NOT NULL)`);
    const row = sqlite.prepare(`SELECT payload FROM _ai_cache WHERE hash = ?`).get(hash) as { payload: string } | undefined;
    if (!row) return null;
    return JSON.parse(row.payload);
  } catch (e) {
    console.error('Cache read failed:', e);
    return null;
  }
}

async function setCachedResponse(hash: string, payload: GeneratedManual): Promise<void> {
  try {
    sqlite.exec(`CREATE TABLE IF NOT EXISTS _ai_cache (hash TEXT PRIMARY KEY, payload TEXT NOT NULL, created_at INTEGER NOT NULL)`);
    sqlite.prepare(`INSERT OR REPLACE INTO _ai_cache (hash, payload, created_at) VALUES (?, ?, ?)`).run(hash, JSON.stringify(payload), Date.now());
  } catch (e) {
    console.error('Cache write failed:', e);
  }
}

// ============================================================
// AI FALLBACK — když LLM vrátí neplatný JSON
// ============================================================
function buildFallbackResponse(query: string): GeneratedManual {
  return {
    title: `Návod: ${query}`,
    content: {
      overview: `Toto je stručný návod k tématu **${query}**.`,
      quickStart: ['Definujte cíl', 'Seberte potřebné informace', 'Postupujte krok za krokem'],
      details: `## Detaily\n\nBohužel se nepodařilo vygenerovat plný obsah. Zkuste dotaz upřesnit nebo to zkusit znovu.`,
      warnings: ['Obsah byl vygenerován jako záložní řešení.'],
      troubleshooting: ['Zkuste zadat konkrétnější dotaz.'],
    },
    tags: ['návod', 'fallback'],
    marketing: 'Návod vygenerovaný umělou inteligencí.',
    stats: 'Záložní režim — AI nevrátila platný formát.',
    entities: [],
  };
}

async function callLLM(query: string, outline?: string[], relevantNodes: RelevantNode[] = []): Promise<GeneratedManual> {
  const model = process.env.LLM_MODEL || 'nemotron-3-super';

  const knowledgeContext = relevantNodes.length
    ? `EXISTUJÍCÍ ZNALOSTI Z VĚDOMOSTNÍ BÁZE (využij je, pokud souvisí s dotazem):\n${relevantNodes
        .map((n) => `- [${n.type}] ${n.name}: ${n.content ? n.content.substring(0, 200) : 'bez obsahu'}`)
        .join('\n')}`
    : '';

  const outlineBlock =
    outline && Array.isArray(outline) && outline.length > 0
      ? `PŘEDPŘIPRAVENÁ OSNOVA (dodrž ji jako kostru manuálu — rozveď každý bod do detailu):\n${outline.map((s, i) => `${i + 1}. ${s}`).join('\n')}`
      : '';

  const systemPrompt = `
You are "Memotron 3 Super", the ultimate intelligence behind "Manual na všecko" (The Universal Manual).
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

${outlineBlock}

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

  const data = await callOllama({
    model,
    prompt: `Query: ${query}`,
    system: systemPrompt,
    format: 'json',
    numPredict: 4000,
    stream: false,
  });
  const contentString = data.response;

  try {
    return JSON.parse(contentString) as GeneratedManual;
  } catch {
    console.error('JSON Parse Error. Raw response (prvních 500):', contentString.substring(0, 500));
    console.error('JSON Parse Error. Délka response:', contentString.length);
    throw new Error('AI returned invalid JSON format');
  }
}

function sanitizeResponse(parsed: Partial<GeneratedManual>, query: string): GeneratedManual {
  return {
    title: parsed.title || `Návod: ${query}`,
    content: parsed.content || {
      overview: '',
      quickStart: [],
      details: '',
      warnings: [],
      troubleshooting: [],
    },
    marketing: parsed.marketing || 'Návod vygenerovaný umělou inteligencí.',
    stats: parsed.stats || 'Vygenerováno na Manual na všecko.',
    tags: Array.isArray(parsed.tags) ? parsed.tags : [],
    entities: Array.isArray(parsed.entities) ? parsed.entities : [],
  };
}

// ============================================================
// MAIN HANDLER
// ============================================================
export async function POST(req: Request) {
  try {
    const { query, outline } = await req.json();
    if (!query || typeof query !== 'string') {
      return NextResponse.json({ error: 'Query is required' }, { status: 400 });
    }

    const session = await getSession();

    // Rate limit
    const identifier = getRequestIdentifier(req, session);
    const allowed = await checkRateLimit(identifier);
    if (!allowed) {
      return NextResponse.json({ error: 'Příliš mnoho požadavků. Zkuste to za chvíli.' }, { status: 429 });
    }

    // Credits / guest limit
    // - Guest (bez přihlášení): 2 generování denně na IP
    // - Free user: 5 generování denně
    // - Premium/admin: neomezeno
    const isAdmin = !!session?.isAdmin;
    const premium = isAdmin || (session ? await isPremium(session.id) : false);

    if (!premium) {
      if (session) {
        const credits = await getCreditStatus(session.id);
        if (!credits.hasCredits) {
          return NextResponse.json(
            {
              error: 'Denní limit vyčerpán',
              upgrade: true,
              message: 'Máte vyčerpaný denní limit 5 generování. Upgradujte na Premium pro neomezené generování.',
            },
            { status: 403 }
          );
        }
      } else {
        // Guest limit — 2 generování denně na IP
        const guestAllowed = await checkGuestLimit(identifier);
        if (!guestAllowed) {
          return NextResponse.json(
            {
              error: 'Denní limit vyčerpán',
              upgrade: true,
              message: 'Vyčerpali jste denní limit 2 generování zdarma. Přihlaste se pro 5 generování denně, nebo upgradujte na Premium.',
            },
            { status: 403 }
          );
        }
      }
    }

    // Knowledge recall
    const relevantNodes = await db
      .select()
      .from(nodes)
      .where(or(like(nodes.name, `%${query}%`), like(nodes.content, `%${query}%`)))
      .limit(5);

    // Cache
    const queryHash = computeQueryHash(query, outline, process.env.LLM_MODEL);
    const cached = await getCachedResponse(queryHash);

    let parsed: GeneratedManual;
    if (cached) {
      parsed = cached;
    } else {
      try {
        parsed = await callLLM(query, outline, relevantNodes);
        parsed = sanitizeResponse(parsed, query);
        await setCachedResponse(queryHash, parsed);
      } catch (aiError: unknown) {
        console.error('AI call failed, using fallback:', getErrorMessage(aiError));
        parsed = buildFallbackResponse(query);
      }
    }

    if (!premium) {
      if (session) {
        await consumeCredit(session.id);
      } else {
        await consumeGuestCredit(identifier);
      }
    }

    // Save to graph
    const nodeId = randomUUID();
    const metadata = JSON.stringify({
      marketing: parsed.marketing,
      stats: parsed.stats,
      userId: session?.id ?? null,
      createdAt: new Date().toISOString(),
      author: session?.username ?? 'anonym',
    });

    await db.insert(nodes).values({
      id: nodeId,
      type: 'MANUAL',
      name: parsed.title,
      content: JSON.stringify(parsed.content),
      metadata,
      isPublic: true,
      status: 'published',
      score: 0,
      viewCount: 0,
    });

    // Tags
    if (parsed.tags && Array.isArray(parsed.tags)) {
      for (const tagName of parsed.tags) {
        let tag = await db.select().from(tags).where(eq(tags.name, tagName)).get();
        if (!tag) {
          const [newTag] = await db.insert(tags).values({ name: tagName }).returning();
          tag = newTag;
        }
        await db.insert(nodeTags).values({
          nodeId: nodeId,
          tagId: tag.id,
        });
      }
    }

    // Entities → edges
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

    const creditsAfter = !premium && session ? await getCreditStatus(session.id) : null;

    return NextResponse.json({
      ...parsed,
      nodeId,
      credits: creditsAfter,
    });
  } catch (error: unknown) {
    console.error('Generation Error:', error);
    return NextResponse.json(
      {
        error: 'Failed to generate manual',
        details: getErrorMessage(error),
      },
      { status: 500 }
    );
  }
}
