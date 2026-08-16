import { NextResponse } from 'next/server';
import { db } from '@/db';
import { comments, nodes } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getSession } from '@/lib/auth/session';
import { getErrorMessage } from '@/lib/errors';

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Pro komentář se musíte přihlásit' }, { status: 401 });
    }

    const { nodeId, text } = await req.json();
    if (!nodeId || !text || text.trim().length === 0) {
      return NextResponse.json({ error: 'Vyplňte komentář' }, { status: 400 });
    }

    const node = await db.select().from(nodes).where(eq(nodes.id, nodeId)).get();
    if (!node) {
      return NextResponse.json({ error: 'Návod nenalezen' }, { status: 404 });
    }

    const [comment] = await db.insert(comments).values({
      userId: session.id,
      nodeId,
      text: text.trim(),
    }).returning();

    return NextResponse.json({
      id: comment.id,
      text: comment.text,
      createdAt: comment.createdAt,
      author: { id: session.id, username: session.username },
    });
  } catch (error: unknown) {
    console.error('Comment Error:', error);
    return NextResponse.json({ error: 'Komentář selhal', details: getErrorMessage(error) }, { status: 500 });
  }
}
