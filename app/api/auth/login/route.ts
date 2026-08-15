import { NextResponse } from 'next/server';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();
    const user = await db.select().from(users).where(eq(users.email, email)).get();

    if (!user || user.password !== password) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const response = NextResponse.json({ message: 'Logged in successfully', user: { id: user.id, username: user.username } });
    // Set a simple cookie for session
    response.cookies.set('userId', user.id.toString(), { httpOnly: true });
    return response;
  } catch (error) {
    return NextResponse.json({ error: 'Login failed' }, { status: 500 });
  }
}
