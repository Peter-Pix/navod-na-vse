import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';

const OLLAMA_API_KEY = process.env.OLLAMA_API_KEY;
const OUTLINE_MODEL = process.env.OUTLINE_MODEL || 'gemma4:31b';

export async function POST(req: Request) {
  try {
    const { query } = await req.json();
    if (!query) return NextResponse.json({ error: 'Query is required' }, { status: 400 });

    // Vyžadujeme přihlášení (stejně jako generování)
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Pro generování se musíte přihlásit' }, { status: 401 });
    }

    if (!OLLAMA_API_KEY) {
      throw new Error('Missing OLLAMA_API_KEY in environment variables');
    }

    const prompt = `Vytvoř osnovu manuálu pro: ${query}. 
Vrať 6-10 krátkých bodů (kroků), každý na nový řádek, česky, bez číslování, max 6 slov na bod. 
Jen body, žádný úvod ani závěr.`;

    const response = await fetch('https://api.ollama.com/api/generate', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OLLAMA_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: OUTLINE_MODEL,
        prompt,
        stream: false,
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Ollama Cloud API error: ${response.status} - ${errorData}`);
    }

    const data = await response.json();
    const raw = data.response || '';

    // Rozparsujeme body (každý na nový řádek, očistíme)
    const steps = raw
      .split('\n')
      .map((line: string) => line.trim().replace(/^[-•*]\s*/, '').replace(/^\d+[.)]\s*/, ''))
      .filter((line: string) => line.length > 0)
      .slice(0, 10);

    return NextResponse.json({ steps, model: OUTLINE_MODEL });
  } catch (error: any) {
    console.error('Outline Error:', error);
    return NextResponse.json({ error: 'Chyba při generování osnovy', details: error.message }, { status: 500 });
  }
}
