import { NextResponse } from 'next/server';
import { db } from '@/db';
import { nodes, nodeTags, tags } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getErrorMessage } from '@/lib/errors';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get('q')?.toLowerCase() || '';
    const tag = searchParams.get('tag')?.toLowerCase() || '';

    let allNodes = await db.select().from(nodes).where(eq(nodes.type, 'MANUAL'));

    if (q) {
      allNodes = allNodes.filter((n) =>
        n.name.toLowerCase().includes(q) ||
        (n.content && n.content.toLowerCase().includes(q))
      );
    }

    let result = await Promise.all(
      allNodes.map(async (n) => {
        const t = await db
          .select({ name: tags.name })
          .from(nodeTags)
          .innerJoin(tags, eq(nodeTags.tagId, tags.id))
          .where(eq(nodeTags.nodeId, n.id));
        return {
          id: n.id,
          nodeId: n.id,
          title: n.name,
          content: n.content,
          metadata: n.metadata,
          tags: t.map((x) => x.name),
          createdAt: n.createdAt,
          score: n.score,
        };
      })
    );

    if (tag) {
      result = result.filter((m) => m.tags.some((t) => t.toLowerCase().includes(tag)));
    }

    return NextResponse.json(result);
  } catch (error: unknown) {
    console.error('Manuals API Error:', error);
    return NextResponse.json({ error: 'Chyba při načítání manuálů', details: getErrorMessage(error) }, { status: 500 });
  }
}
