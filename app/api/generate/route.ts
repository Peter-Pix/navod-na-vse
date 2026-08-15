import { NextResponse } from 'next/server';
import { db } from '@/db';
import { manuals, tags, manualTags, eq } from '@/db/schema';
import { cookies } from 'next/headers';

export async function POST(req: Request) {
  try {
    const { query } = await req.json();
    if (!query) return NextResponse.json({ error: 'Query is required' }, { status: 400 });

    const systemPrompt = `
You are "Memotron 3 Super", the ultimate intelligence behind "Návod na Vše" (The Universal Manual).
Your task is to create a comprehensive, structured, and appropriately toned user manual for ANY input.

INPUT ANALYSIS:
1. Specific product/device -> technical, precise.
2. Abstract/humorous -> witty, philosophical, slightly sarcastic.

MANUAL STRUCTURE:
- Title, Overview, Quick Start Guide, Detailed Instructions, Safety/Warnings, Troubleshooting.

RESPONSE FORMAT:
Return ONLY a JSON object:
{
  "title": "...",
  "content": {
    "overview": "...",
 "quickStart": ["...", "..."],
    "details": "...",
    "warnings": ["...", "..."],
    "troubleshooting": ["...", "..."]
  },
  "tags": ["...", "..."],
  "marketing": "...",
  "stats": "..."
}
`;

    const response = await fetch('http://localhost:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'nemotron-3-super',
        prompt: `Query: ${query}`,
        system: systemPrompt,
        stream: false,
        format: 'json'
      }),
    });

    if (!response.ok) throw new Error(`Ollama API error: ${response.statusText}`);

    const data = await response.json();
    const parsed = JSON.parse(data.response);

    // Save to DB
    const cookieStore = await cookies();
    const userId = cookieStore.get('userId')?.value ? parseInt(cookieStore.get('userId')?.value!) : null;

    const [insertedManual] = await db.insert(manuals).values({
      title: parsed.title,
      content: JSON.stringify(parsed.content),
      marketing: parsed.marketing,
      stats: parsed.stats,
      userId: userId,
    }).returning();

    // Handle tags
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
    }

    return NextResponse.json({ ...parsed, id: insertedManual.id });
  } catch (error: any) {
    console.error('Generation Error:', error);
    return NextResponse.json({ error: 'Failed to generate manual' }, { status: 500 });
  }
}
