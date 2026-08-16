import { NextResponse } from 'next/server';
import { db } from '@/db';
import { nodes, users, edges, comments, nodeVotes } from '@/db/schema';
import { eq, sql } from 'drizzle-orm';
import { getSession } from '@/lib/auth/session';
import { getErrorMessage } from '@/lib/errors';

export async function GET() {
  try {
    const session = await getSession();
    if (!session?.isAdmin) {
      return NextResponse.json({ error: 'Nemáte oprávnění' }, { status: 403 });
    }

    const nodeCount = await db.select({ c: sql`COUNT(*)` }).from(nodes).get();
    const manualCount = await db.select({ c: sql`COUNT(*)` }).from(nodes).where(eq(nodes.type, 'MANUAL')).get();
    const userCount = await db.select({ c: sql`COUNT(*)` }).from(users).get();
    const edgeCount = await db.select({ c: sql`COUNT(*)` }).from(edges).get();
    const commentCount = await db.select({ c: sql`COUNT(*)` }).from(comments).get();
    const voteCount = await db.select({ c: sql`COUNT(*)` }).from(nodeVotes).get();

    return NextResponse.json({
      stats: {
        nodes: Number(nodeCount?.c || 0),
        manuals: Number(manualCount?.c || 0),
        users: Number(userCount?.c || 0),
        edges: Number(edgeCount?.c || 0),
        comments: Number(commentCount?.c || 0),
        votes: Number(voteCount?.c || 0),
      },
    });
  } catch (error: unknown) {
    return NextResponse.json({ error: 'Chyba', details: getErrorMessage(error) }, { status: 500 });
  }
}
