"use client";
import { useState } from 'react';
import Header from '@/components/Header';
import CinematicLoader from '@/components/CinematicLoader';
import MarkdownRenderer from '@/components/MarkdownRenderer';

// Odstraní úvodní číslo z kroku ("1. text", "1) text", "1 - text" → "text")
function cleanStep(step: string): string {
  return step.replace(/^\s*\d+[\s.)-]+\s*/, '').trim();
}

export default function Home() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [manual, setManual] = useState<any>(null);
  const [error, setError] = useState('');
  const [credits, setCredits] = useState<any>(null);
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
          {/* Hlavička */}
          <div className="mb-12 text-center">
            <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter mb-2">
              Návod na <span className="text-blue-600">Vše</span>
            </h1>
            <p className="text-slate-500 uppercase text-xs tracking-widest">
              Komunitní platforma manuálů // Memotron 3 Super
            </p>
          </div>

          {/* Vstupní sekce */}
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
                Zbývající generování dnes: <span className="font-bold text-blue-600">{credits.remaining}/{credits.max}</span>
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

          {/* Cinematická načítací animace */}
          {loading && <CinematicLoader query={query} steps={outlineSteps} />}

          {/* Zobrazení manuálu */}
          {manual && !loading && (
            <div className="space-y-8">
              {/* Marketing + stats karty */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2 p-5 bg-gradient-to-r from-blue-50 to-blue-100 border-l-4 border-blue-600 italic text-sm text-slate-700 rounded-r-lg">
                  „{manual.marketing}"
                </div>
                <div className="p-5 bg-gradient-to-r from-yellow-50 to-amber-100 border-l-4 border-amber-500 font-bold text-xs uppercase text-amber-800 rounded-r-lg flex items-center">
                  📈 {manual.stats}
                </div>
              </div>

              <div className="bg-white border-2 border-slate-900 p-6 md:p-10 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
                {/* Tagy */}
                <div className="flex flex-wrap gap-2 mb-6">
                  {manual.tags?.map((tag: string) => (
                    <span key={tag} className="px-2.5 py-1 bg-slate-100 text-[10px] font-bold uppercase rounded-full text-slate-600 border border-slate-200">
                      #{tag}
                    </span>
                  ))}
                </div>

                <h2 className="text-3xl md:text-4xl font-black uppercase mb-8 border-b-4 border-slate-900 pb-3 leading-tight">
                  {manual.title}
                </h2>

                <div className="space-y-12">
                  {/* Úvod */}
                  <section>
                    <h3 className="text-sm font-black uppercase text-slate-900 tracking-wider mb-4">Úvod</h3>
                    <MarkdownRenderer content={manual.content.overview} />
                  </section>

                  {/* Rychlý start — číslované kroky (čísla 3× menší) */}
                  <section>
                    <h3 className="text-sm font-black uppercase text-slate-900 tracking-wider mb-4">Rychlý start</h3>
                    <div className="space-y-3">
                      {manual.content.quickStart.map((step: string, i: number) => (
                        <div key={i} className="flex gap-3 items-start">
                          <span className="flex-shrink-0 w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center text-[8px] font-bold mt-1">
                            {i + 1}
                          </span>
                          <div className="flex-1">
                            <MarkdownRenderer content={cleanStep(step)} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Podrobný návod */}
                  <section>
                    <h3 className="text-sm font-black uppercase text-slate-900 tracking-wider mb-4">Podrobný návod</h3>
                    <MarkdownRenderer content={manual.content.details} />
                  </section>

                  {/* Varování a řešení problémů */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <section className="p-5 bg-red-50 border border-red-200 rounded-xl">
                      <h3 className="text-sm font-black uppercase text-red-700 tracking-wider mb-3">Varování</h3>
                      <ul className="space-y-2.5 text-sm text-red-800">
                        {manual.content.warnings.map((w: string, i: number) => (
                          <li key={i} className="flex gap-2">
                            <span className="text-red-500 mt-0.5">•</span>
                            <div className="flex-1"><MarkdownRenderer content={w} /></div>
                          </li>
                        ))}
                      </ul>
                    </section>

                    <section className="p-5 bg-green-50 border border-green-200 rounded-xl">
                      <h3 className="text-sm font-black uppercase text-green-700 tracking-wider mb-3">Řešení problémů</h3>
                      <ul className="space-y-2.5 text-sm text-green-800">
                        {manual.content.troubleshooting.map((t: string, i: number) => (
                          <li key={i} className="flex gap-2">
                            <span className="text-green-500 mt-0.5">•</span>
                            <div className="flex-1"><MarkdownRenderer content={t} /></div>
                          </li>
                        ))}
                      </ul>
                    </section>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
