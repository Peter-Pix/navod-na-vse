import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { callOllama } from '@/lib/llm';
import { sqlite } from '@/db';
import { createHash } from 'crypto';
import { getErrorMessage } from '@/lib/errors';

const OUTLINE_MODEL = process.env.OUTLINE_MODEL || 'gemma4:31b';

// Rate limit (stejný mechanismus jako generate)
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 20;

function checkRateLimit(identifier: string): boolean {
  const windowStart = Date.now() - RATE_LIMIT_WINDOW_MS;
  const key = `rate_limit:outline:${identifier}`;
  try {
    sqlite.exec(`CREATE TABLE IF NOT EXISTS _rate_limits (key TEXT NOT NULL, ts INTEGER NOT NULL)`);
    sqlite.prepare(`DELETE FROM _rate_limits WHERE ts < ?`).run(windowStart);
    const row = sqlite.prepare(`SELECT COUNT(*) as c FROM _rate_limits WHERE key = ?`).get(key) as { c: number } | undefined;
    if ((row?.c ?? 0) >= RATE_LIMIT_MAX) return false;
    sqlite.prepare(`INSERT INTO _rate_limits (key, ts) VALUES (?, ?)`).run(key, Date.now());
    return true;
  } catch (e) {
    console.error('Outline rate limit failed:', e);
    return true;
  }
}

function getCachedOutline(hash: string): string[] | null {
  try {
    sqlite.exec(`CREATE TABLE IF NOT EXISTS _outline_cache (hash TEXT PRIMARY KEY, steps TEXT NOT NULL, created_at INTEGER NOT NULL)`);
    const row = sqlite.prepare(`SELECT steps FROM _outline_cache WHERE hash = ?`).get(hash) as { steps: string } | undefined;
    if (!row) return null;
    return JSON.parse(row.steps);
  } catch (e) {
    console.error('Outline cache read failed:', e);
    return null;
  }
}

function setCachedOutline(hash: string, steps: string[]): void {
  try {
    sqlite.exec(`CREATE TABLE IF NOT EXISTS _outline_cache (hash TEXT PRIMARY KEY, steps TEXT NOT NULL, created_at INTEGER NOT NULL)`);
    sqlite.prepare(`INSERT OR REPLACE INTO _outline_cache (hash, steps, created_at) VALUES (?, ?, ?)`).run(hash, JSON.stringify(steps), Date.now());
  } catch (e) {
    console.error('Outline cache write failed:', e);
  }
}

export async function POST(req: Request) {
  try {
    const { query } = await req.json();
    if (!query || typeof query !== 'string') {
      return NextResponse.json({ error: 'Query is required' }, { status: 400 });
    }

    const session = await getSession();
    const forwarded = req.headers.get('x-forwarded-for');
    const ip = forwarded?.split(',')[0]?.trim() || 'unknown';
    const identifier = session ? `user:${session.id}` : `ip:${ip}`;
    if (!checkRateLimit(identifier)) {
      return NextResponse.json({ error: 'Příliš mnoho požadavků. Zkuste to za chvíli.' }, { status: 429 });
    }

    const hash = createHash('sha256').update(`${query}|${OUTLINE_MODEL}`).digest('hex');
    const cached = getCachedOutline(hash);
    if (cached) {
      return NextResponse.json({ steps: cached, model: OUTLINE_MODEL, cached: true });
    }

    const prompt = `Vytvoř osnovu manuálu pro: ${query}. 
Vrať 6-10 krátkých bodů (kroků), každý na nový řádek, česky, bez číslování, max 6 slov na bod. 
Jen body, žádný úvod ani závěr.`;

    const data = await callOllama({
      model: OUTLINE_MODEL,
      prompt,
      stream: false,
    });

    const raw = data.response || '';
    const steps = raw
      .split('\n')
      .map((line: string) => line.trim().replace(/^[-•*]\s*/, '').replace(/^\d+[.)]\s*/, ''))
      .filter((line: string) => line.length > 0)
      .slice(0, 10);

    setCachedOutline(hash, steps);

    return NextResponse.json({ steps, model: OUTLINE_MODEL });
  } catch (error: unknown) {
    console.error('Outline Error:', error);
    return NextResponse.json({ error: 'Chyba při generování osnovy', details: getErrorMessage(error) }, { status: 500 });
  }
}
