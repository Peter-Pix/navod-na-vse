import { SignJWT, jwtVerify, JWTPayload } from 'jose';
import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';

const secret = new TextEncoder().encode(process.env.JWT_SECRET || 'change-me-in-production');
const ALG = 'HS256';

export interface SessionUser {
  id: number;
  username: string;
  email: string;
  plan: 'free' | 'premium';
  isAdmin?: boolean;
}

export async function createSession(user: SessionUser) {
  const token = await new SignJWT(user as unknown as JWTPayload)
    .setProtectedHeader({ alg: ALG })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(secret);

  const cookieStore = await cookies();
  cookieStore.set('session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,
    path: '/',
  });
}

export async function getSession(req?: NextRequest): Promise<SessionUser | null> {
  let token: string | undefined;
  
  if (req) {
    token = req.cookies.get('session')?.value;
  } else {
    const cookieStore = await cookies();
    token = cookieStore.get('session')?.value;
  }

  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: [ALG] });
    return payload as unknown as SessionUser;
  } catch {
    return null;
  }
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete('session');
}
