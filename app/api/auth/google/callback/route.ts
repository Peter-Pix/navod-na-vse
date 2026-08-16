import { NextResponse } from 'next/server';
import { OAuth2Client } from 'google-auth-library';
import { SignJWT } from 'jose';
import { db } from '@/db';
import { users, userCredits } from '@/db/schema';
import { eq } from 'drizzle-orm';

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID!;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET!;
const APP_URL = process.env.APP_URL || 'http://localhost:3000';
const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'change-me-in-production');

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const error = searchParams.get('error');

  if (error) {
    return NextResponse.redirect(`${APP_URL}/?auth_error=${encodeURIComponent(error)}`);
  }
  if (!code) {
    return NextResponse.redirect(`${APP_URL}/?auth_error=no_code`);
  }
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    return NextResponse.redirect(`${APP_URL}/?auth_error=not_configured`);
  }

  try {
    const oAuth2Client = new OAuth2Client(
      GOOGLE_CLIENT_ID,
      GOOGLE_CLIENT_SECRET,
      `${APP_URL}/api/auth/google/callback`
    );

    const { tokens } = await oAuth2Client.getToken(code);
    if (!tokens.id_token) {
      throw new Error('No id_token returned from Google');
    }

    const ticket = await oAuth2Client.verifyIdToken({
      idToken: tokens.id_token,
      audience: GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload?.email) {
      throw new Error('No email in Google payload');
    }

    const email = payload.email;
    const name = payload.name || payload.email.split('@')[0];
    const picture = payload.picture || null;
    const googleId = payload.sub;

    // Najdeme nebo vytvoříme uživatele
    let [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

    if (!user) {
      const result = await db.insert(users).values({
        username: name.toLowerCase().replace(/\\s+/g, '_').replace(/[^a-z0-9_]/g, '').slice(0, 30),
        email,
        password: null,
        plan: 'free',
        googleId,
        avatarUrl: picture,
      }).returning();
      user = result[0];

      // Inicializace denních kreditů pro nového uživatele
      const today = new Date().toISOString().split('T')[0];
      await db.insert(userCredits).values({
        userId: user.id,
        date: today,
        usedCount: 0,
        maxCount: 5,
      });
    } else if (!user.googleId) {
      await db.update(users)
        .set({ googleId, avatarUrl: picture || user.avatarUrl, updatedAt: new Date() })
        .where(eq(users.id, user.id));
    }

    // Vytvoříme JWT session token (čistý SessionUser, bez citlivých dat)
    const token = await new SignJWT({
      id: user.id,
      username: user.username,
      email: user.email,
      plan: user.plan,
      isAdmin: !!user.isAdmin,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('7d')
      .sign(JWT_SECRET);

    const response = NextResponse.redirect(`${APP_URL}/feed`);
    response.cookies.set('session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });
    return response;
  } catch (err) {
    console.error('Google auth callback error:', err);
    const message = err instanceof Error ? err.message : 'unknown_error';
    return NextResponse.redirect(`${APP_URL}/?auth_error=${encodeURIComponent(message)}`);
  }
}
