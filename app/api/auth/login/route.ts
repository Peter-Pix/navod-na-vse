import { NextResponse } from 'next/server';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { verifyPassword } from '@/lib/auth/password';
import { createSession } from '@/lib/auth/session';
import { getErrorMessage } from '@/lib/errors';

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Vyplňte email a heslo' }, { status: 400 });
    }

    const user = await db.select().from(users).where(eq(users.email, email)).get();
    if (!user || !user.password) {
      // Uživatel neexistuje, nebo je registrovaný přes Google (nemá heslo)
      return NextResponse.json({ error: 'Špatný email nebo heslo' }, { status: 401 });
    }

    const valid = await verifyPassword(password, user.password);
    if (!valid) {
      return NextResponse.json({ error: 'Špatný email nebo heslo' }, { status: 401 });
    }

    await createSession({
      id: user.id,
      username: user.username,
      email: user.email,
      plan: user.plan as 'free' | 'premium',
      isAdmin: !!user.isAdmin,
    });

    return NextResponse.json({
      id: user.id,
      username: user.username,
      email: user.email,
      plan: user.plan,
    });
  } catch (error: unknown) {
    console.error('Login Error:', error);
    return NextResponse.json({ error: 'Přihlášení selhalo', details: getErrorMessage(error) }, { status: 500 });
  }
}
