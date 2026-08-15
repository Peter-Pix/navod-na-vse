import { NextResponse } from 'next/server';
import { db } from '@/db';
import { likes } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { cookies } from 'next/headers';

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const cookieStore = await cookies();
  const userId = cookieStore.get('userId')?.value;
  
  if (!userId) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });

  const manualId = parseInt(params.id);
  
  const existing = await db.select().from(likes).where(and(eq(likes.userId, parseInt(userId)), eq(likes.manualId, manualId)));
  
  if (existing.length > 0) {
    await db.delete(likes).where(and(eq(likes.userId, parseInt(userId)), eq(likes.manualId, manualId)));
    return NextResponse.json({ status: 'unliked' });
  }

  await db.insert(likes).values({ userId: parseInt(userId), manualId });
  return NextResponse.json({ status: 'liked' });
}

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const manualId = parseInt(params.id);
  const res = await db.select().from(likes).where(eq(likes.manualId, manualId));
  return NextResponse.json({ count: res.length });
}
