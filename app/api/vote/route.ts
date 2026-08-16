import { NextResponse } from 'next/server';
import { db } from '@/db';
import { nodeVotes, nodes } from '@/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { getSession } from '@/lib/auth/session';
import { getErrorMessage } from '@/lib/errors';

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Pro hlasování se musíte přihlásit' }, { status: 401 });
    }

    const { nodeId, value } = await req.json();
    if (!nodeId || (value !== 1 && value !== -1)) {
      return NextResponse.json({ error: 'Neplatný požadavek' }, { status: 400 });
    }

    // Ověříme existenci node
    const node = await db.select().from(nodes).where(eq(nodes.id, nodeId)).get();
    if (!node) {
      return NextResponse.json({ error: 'Návod nenalezen' }, { status: 404 });
    }

    // Upsert hlasu
    const existingVote = await db
      .select()
      .from(nodeVotes)
      .where(and(eq(nodeVotes.userId, session.id), eq(nodeVotes.nodeId, nodeId)))
      .get();

    if (existingVote) {
      if (existingVote.value === value) {
        // Odhlasování - smažeme
        await db
          .delete(nodeVotes)
          .where(and(eq(nodeVotes.userId, session.id), eq(nodeVotes.nodeId, nodeId)));
      } else {
        // Změna hlasu
        await db
          .update(nodeVotes)
          .set({ value })
          .where(and(eq(nodeVotes.userId, session.id), eq(nodeVotes.nodeId, nodeId)));
      }
    } else {
      await db.insert(nodeVotes).values({
        userId: session.id,
        nodeId,
        value,
      });
    }

    // Přepočítáme score v nodes
    const voteSum = await db
      .select({ sum: sql`COALESCE(SUM(value), 0)` })
      .from(nodeVotes)
      .where(eq(nodeVotes.nodeId, nodeId))
      .get();

    await db
      .update(nodes)
      .set({ score: Number(voteSum?.sum || 0) })
      .where(eq(nodes.id, nodeId));

    return NextResponse.json({
      nodeId,
      value,
      totalScore: Number(voteSum?.sum || 0),
    });
  } catch (error: unknown) {
    console.error('Vote Error:', error);
    return NextResponse.json({ error: 'Hlasování selhalo', details: getErrorMessage(error) }, { status: 500 });
  }
}
