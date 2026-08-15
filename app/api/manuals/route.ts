import { NextResponse } from 'next/server';
import { db } from '@/db';
import { manuals, manualTags, tags } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q');
  const tag = searchParams.get('tag');

  let allManuals = await db.select().from(manuals);

  if (q) {
    allManuals = allManuals.filter(m => m.title.toLowerCase().includes(q?.toLowerCase() || ''));
  }

  const result = await Promise.all(allManuals.map(async (m) => {
    const mTags = await db.select({ name: tags.name })
      .from(manualTags)
      .innerJoin(tags, eq(manualTags.tagId, tags.id))
      .where(eq(manualTags.manualId, m.id));
    return { ...m, tags: mTags.map(t => t.name) };
  }));

  if (tag) {
    result = result.filter(m => m.tags.includes(tag));
  }

  return NextResponse.json(result);
}
