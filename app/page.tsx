"use client";
import { useState } from 'react';
import Header from '@/components/Header';
import CinematicLoader from '@/components/CinematicLoader';
import ManualView, { type ManualContent } from '@/components/ManualView';

interface GeneratedManual {
  title: string;
  content: ManualContent;
  tags?: string[];
  marketing?: string;
  stats?: string;
}

interface CreditStatus {
  remaining: number;
  max: number;
}

export default function Home() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [manual, setManual] = useState<GeneratedManual | null>(null);
  const [error, setError] = useState('');
  const [credits, setCredits] = useState<CreditStatus | null>(null);
  const [outlineSteps, setOutlineSteps] = useState<string[]>([]);

  const generateManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query) return;

    setLoading(true);
    setError('');
    setManual(null);
    setCredits(null);
    setOutlineSteps([]);

    try {
      // 1. Nejdřív vygenerujeme osnovu (rychlé, ~2s) — body pro animaci
      let steps: string[] = [];
      try {
        const outlineRes = await fetch('/api/generate-outline', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query }),
        });
        if (outlineRes.ok) {
          const outlineData = await outlineRes.json();
          steps = outlineData.steps || [];
          setOutlineSteps(steps);
        }
      } catch {
        // Pokud osnova selže, pokračujeme bez ní (loader ukáže generické fáze)
      }

      // 2. Pak vygenerujeme plný návod (dlouhé, 60-90s)
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, outline: steps }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.message || 'Chyba generování');
      setManual(data);
      setCredits(data.credits);
    } catch (err: any) {
      setError(err.message || 'Něco se pokazilo');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <Header />

      <main className="p-4 md:p-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-12 text-center">
            <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter mb-2">
              Návod na <span className="text-blue-600">Vše</span>
            </h1>
            <p className="text-slate-500 uppercase text-xs tracking-widest">
              Komunitní platforma manuálů // Memotron 3 Super
            </p>
          </div>

          <div className="mb-12">
            <form onSubmit={generateManual} className="flex gap-2">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Zadej věc, člověka, den nebo zařízení..."
                className="flex-1 p-4 bg-white border-2 border-slate-300 focus:border-blue-500 outline-none transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
              />
              <button
                disabled={loading}
                className="px-6 py-4 bg-blue-600 text-white font-bold uppercase hover:bg-blue-700 disabled:bg-slate-400 transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-x-1 active:translate-y-1 active:shadow-none"
              >
                {loading ? 'Generuji...' : 'Generuj'}
              </button>
            </form>

            {credits && (
              <p className="mt-3 text-xs font-mono text-slate-500">
                Zbývající generování dnes:{' '}
                <span className="font-bold text-blue-600">
                  {credits.remaining}/{credits.max}
                </span>
              </p>
            )}

            {error && (
              <div className="mt-4 p-4 bg-red-50 border-l-4 border-red-600">
                <p className="text-red-700 font-bold">⚠️ {error}</p>
                {error.includes('limit') && (
                  <a href="/pricing" className="text-sm text-blue-600 underline mt-1 inline-block">
                    Upgraduj na Premium →
                  </a>
                )}
              </div>
            )}
          </div>

          {loading && <CinematicLoader query={query} steps={outlineSteps} />}

          {manual && !loading && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2 p-5 bg-gradient-to-r from-blue-50 to-blue-100 border-l-4 border-blue-600 italic text-sm text-slate-700 rounded-r-lg">
                  „{manual.marketing}"
                </div>
                <div className="p-5 bg-gradient-to-r from-yellow-50 to-amber-100 border-l-4 border-amber-500 font-bold text-xs uppercase text-amber-800 rounded-r-lg flex items-center">
                  📈 {manual.stats}
                </div>
              </div>

              <ManualView title={manual.title} content={manual.content} tags={manual.tags} />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
