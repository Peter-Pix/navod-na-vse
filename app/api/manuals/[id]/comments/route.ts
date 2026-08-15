import { NextResponse } from 'next/server';
import { db } from '@/db';
import { comments } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { cookies } from 'next/headers';

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const { text } = await req.json();
  const cookieStore = await cookies();
  const userId = cookieStore.get('userId')?.value;

  if (!userId) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  await db.insert(comments).values({
    userId: parseInt(userId),
    manualId: parseInt(params.id),
    text,
  });

  return NextResponse.json({ message: 'Comment added' });
}

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const res = await db.select().from(comments).where(eq(comments.manualId, parseInt(params.id)));
  return NextResponse.json(res);
}
