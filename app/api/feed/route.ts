import { NextResponse } from 'next/server';
import { db } from '@/db';
import { nodes, users, nodeVotes, nodeTags, tags } from '@/db/schema';
import { eq, desc, asc, sql, inArray, and } from 'drizzle-orm';
import { getSession } from '@/lib/auth/session';
import { getErrorMessage } from '@/lib/errors';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const sort = searchParams.get('sort') || 'newest';
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);
    const offset = parseInt(searchParams.get('offset') || '0');

    let orderByClause;
    if (sort === 'newest') {
      orderByClause = desc(nodes.createdAt);
    } else if (sort === 'oldest') {
      orderByClause = asc(nodes.createdAt);
    } else if (sort === 'best') {
      orderByClause = desc(sql`COALESCE((SELECT SUM(value) FROM node_votes WHERE node_id = ${nodes.id}), 0)`);
    } else {
      orderByClause = desc(nodes.score);
    }

    const result = await db
      .select({
        node: nodes,
        author: users,
        votes: sql`COALESCE((SELECT SUM(value) FROM node_votes WHERE node_id = ${nodes.id}), 0)`.as('votes'),
      })
      .from(nodes)
      .leftJoin(users, sql`json_extract(${nodes.metadata}, '$.userId') = ${users.id}`)
      .where(sql`${nodes.type} = 'MANUAL' AND ${nodes.isPublic} = 1`)
      .orderBy(orderByClause)
      .limit(limit)
      .offset(offset);

    const session = await getSession();
    const userVotes = new Map();

    if (session) {
      const nodeIds = result.map((r) => r.node.id);
      if (nodeIds.length > 0) {
        const votes = await db
          .select()
          .from(nodeVotes)
          .where(and(eq(nodeVotes.userId, session.id), inArray(nodeVotes.nodeId, nodeIds)));
        votes.forEach((v) => userVotes.set(v.nodeId, v.value));
      }
    }

    const feed = await Promise.all(
      result.map(async (r) => {
        const tagRows = await db
          .select({ name: tags.name })
          .from(nodeTags)
          .innerJoin(tags, eq(nodeTags.tagId, tags.id))
          .where(eq(nodeTags.nodeId, r.node.id));
        return {
          id: r.node.id,
          title: r.node.name,
          metadata: r.node.metadata ? JSON.parse(r.node.metadata) : null,
          createdAt: r.node.createdAt,
          score: r.node.score,
          votes: Number(r.votes),
          userVote: userVotes.get(r.node.id) || null,
          author: r.author ? { id: r.author.id, username: r.author.username } : null,
          tags: tagRows.map((t) => t.name),
        };
      })
    );

    return NextResponse.json({ feed, sort, limit, offset });
  } catch (error: unknown) {
    console.error('Feed Error:', error);
    return NextResponse.json({ error: 'Chyba feedu', details: getErrorMessage(error) }, { status: 500 });
  }
}
