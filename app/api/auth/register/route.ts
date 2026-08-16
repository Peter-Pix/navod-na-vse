import { NextResponse } from 'next/server';
import { db } from '@/db';
import { users, userCredits } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { hashPassword } from '@/lib/auth/password';
import { createSession } from '@/lib/auth/session';
import { getErrorMessage } from '@/lib/errors';

export async function POST(req: Request) {
  try {
    const { username, email, password } = await req.json();

    if (!username || !email || !password) {
      return NextResponse.json({ error: 'Vyplňte všechna pole' }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ error: 'Heslo musí mít alespoň 6 znaků' }, { status: 400 });
    }

    // Check existing user
    const existing = await db.select().from(users).where(eq(users.email, email)).get();
    if (existing) {
      return NextResponse.json({ error: 'Uživatel s tímto emailem již existuje' }, { status: 409 });
    }

    // Create user
    const hashed = await hashPassword(password);
    const [newUser] = await db.insert(users).values({
      username,
      email,
      password: hashed,
      plan: 'free',
    }).returning();

    // Initialize daily credits
    const today = new Date().toISOString().split('T')[0];
    await db.insert(userCredits).values({
      userId: newUser.id,
      date: today,
      usedCount: 0,
      maxCount: 5,
    });

    // Create session
    await createSession({
      id: newUser.id,
      username: newUser.username,
      email: newUser.email,
      plan: newUser.plan as 'free' | 'premium',
      isAdmin: !!newUser.isAdmin,
    });

    return NextResponse.json({
      id: newUser.id,
      username: newUser.username,
      email: newUser.email,
      plan: newUser.plan,
    });
  } catch (error: unknown) {
    console.error('Register Error:', error);
    return NextResponse.json({ error: 'Registrace selhala', details: getErrorMessage(error) }, { status: 500 });
  }
}
