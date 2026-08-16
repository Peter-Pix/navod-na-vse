import { NextResponse } from 'next/server';
import { db } from '@/db';
import { nodes, users, nodeVotes, comments, edges, nodeTags, nodeVersions, manuals } from '@/db/schema';
import { eq, or, sql } from 'drizzle-orm';
import { getSession } from '@/lib/auth/session';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await getSession();

    const node = await db.select().from(nodes).where(eq(nodes.id, id)).get();
    if (!node) {
      return NextResponse.json({ error: 'Návod nenalezen' }, { status: 404 });
    }

    const metadata = node.metadata ? JSON.parse(node.metadata) : {};
    if (!node.isPublic && (!session || metadata.userId !== session.id)) {
      return NextResponse.json({ error: 'Návod není veřejný' }, { status: 403 });
    }

    await db
      .update(nodes)
      .set({ viewCount: (node.viewCount || 0) + 1 })
      .where(eq(nodes.id, id));

    const content = node.content ? JSON.parse(node.content) : null;

    const author = metadata.userId
      ? await db.select().from(users).where(eq(users.id, metadata.userId)).get()
      : null;

    const voteSum = await db
      .select({ sum: sql`COALESCE(SUM(value), 0)` })
      .from(nodeVotes)
      .where(eq(nodeVotes.nodeId, id))
      .get();

    let userVote = null;
    if (session) {
      const uv = await db
        .select()
        .from(nodeVotes)
        .where(sql`${nodeVotes.userId} = ${session.id} AND ${nodeVotes.nodeId} = ${id}`)
        .get();
      if (uv) userVote = uv.value;
    }

    const nodeComments = await db
      .select({
        id: comments.id,
        text: comments.text,
        createdAt: comments.createdAt,
        author: users,
      })
      .from(comments)
      .leftJoin(users, eq(comments.userId, users.id))
      .where(eq(comments.nodeId, id))
      .orderBy(sql`${comments.createdAt} DESC`)
      .all();

    return NextResponse.json({
      id: node.id,
      title: node.name,
      content,
      metadata,
      type: node.type,
      isPublic: node.isPublic,
      status: node.status,
      score: node.score,
      viewCount: (node.viewCount || 0) + 1,
      votes: Number(voteSum?.sum || 0),
      userVote,
      createdAt: node.createdAt,
      updatedAt: node.updatedAt,
      author: author ? { id: author.id, username: author.username } : null,
      comments: nodeComments,
    });
  } catch (error: any) {
    console.error('Node Detail Error:', error);
    return NextResponse.json({ error: 'Chyba při načítání', details: error.message }, { status: 500 });
  }
}


export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await getSession();

    // Ověříme admin roli
    if (!session || !session.isAdmin) {
      return NextResponse.json({ error: 'Nemáte oprávnění mazat návody' }, { status: 403 });
    }

    const node = await db.select().from(nodes).where(eq(nodes.id, id)).get();
    if (!node) {
      return NextResponse.json({ error: 'Návod nenalezen' }, { status: 404 });
    }

    const metadata = node.metadata ? JSON.parse(node.metadata) : {};
    const legacyManualId = metadata.legacyManualId || null;

    // Smažeme související data (edges, votes, comments, tags, versions)
    await db.delete(edges).where(or(eq(edges.fromNodeId, id), eq(edges.toNodeId, id)));
    await db.delete(nodeVotes).where(eq(nodeVotes.nodeId, id));
    await db.delete(comments).where(eq(comments.nodeId, id));
    await db.delete(nodeTags).where(eq(nodeTags.nodeId, id));
    await db.delete(nodeVersions).where(eq(nodeVersions.nodeId, id));

    // Smažeme legacy manual (pokud existuje)
    if (legacyManualId) {
      await db.delete(manuals).where(eq(manuals.id, legacyManualId));
    }

    // Smažeme node
    await db.delete(nodes).where(eq(nodes.id, id));

    return NextResponse.json({ ok: true, message: 'Návod smazán' });
  } catch (error: any) {
    console.error('Node Delete Error:', error);
    return NextResponse.json({ error: 'Chyba při mazání', details: error.message }, { status: 500 });
  }
}
