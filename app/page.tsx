"use client";
import { useState } from 'react';

export default function Home() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [manual, setManual] = useState<any>(null);
  const [error, setError] = useState('');

  const generateManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query) return;

    setLoading(true);
    setError('');
    setManual(null);

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setManual(data);
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 p-4 md:p-8 font-mono">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <header className="mb-12 text-center">
          <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter mb-2">
            Návod na <span className="text-blue-600">Vše</span>
          </h1>
          <p className="text-slate-500 uppercase text-xs tracking-widest">
            Universal Intelligence Manual System // Memotron 3 Super
          </p>
        </header>

        {/* Input Section */}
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
          {error && <p className="mt-4 text-red-500 font-bold">⚠️ {error}</p>}
        </div>

        {/* Manual Display */}
        {manual && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Marketing & Stats Header */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2 p-4 bg-blue-100 border-l-4 border-blue-600 italic text-sm">
                "{manual.marketing}"
              </div>
              <div className="p-4 bg-yellow-100 border-l-4 border-yellow-600 font-bold text-xs uppercase">
                📈 {manual.stats}
              </div>
            </div>

            {/* Main Content Card */}
            <div className="bg-white border-2 border-slate-900 p-6 md:p-10 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
              <div className="flex flex-wrap gap-2 mb-6">
                {manual.tags.map((tag: string) => (
                  <span key={tag} className="px-2 py-1 bg-slate-200 text-[10px] font-bold uppercase rounded">
                    {tag}
                  </span>
                ))}
              </div>
              
              <h2 className="text-3xl font-black uppercase mb-6 border-b-4 border-slate-900 pb-2">
                {manual.title}
              </h2>

              <div className="space-y-8">
                <section>
                  <h3 className="text-sm font-black uppercase text-blue-600 mb-2">Overview</h3>
                  <p className="text-slate-700 leading-relaxed">{manual.content.overview}</p>
                </section>

                <section>
                  <h3 className="text-sm font-black uppercase text-blue-600 mb-2">Quick Start Guide</h3>
                  <ul className="list-decimal list-inside space-y-2">
                    {manual.content.quickStart.map((step: string, i: number) => (
                      <li key={i} className="text-slate-700">{step}</li>
                    ))}
                  </ul>
                </section>

                <section>
                  <h3 className="text-sm font-black uppercase text-blue-600 mb-2">Detailed Instructions</h3>
                  <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">{manual.content.details}</p>
                </section>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <section className="p-4 bg-red-50 border border-red-200">
                    <h3 className="text-sm font-black uppercase text-red-600 mb-2">⚠️ Warnings</h3>
                    <ul className="list-disc list-inside space-y-1 text-sm text-red-800">
                      {manual.content.warnings.map((w: string, i: number) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                  </section>
                  <section className="p-4 bg-green-50 border border-green-200">
                    <h3 className="text-sm font-black uppercase text-green-600 mb-2">🛠️ Troubleshooting</h3>
                    <ul className="list-disc list-inside space-y-1 text-sm text-green-800">
                      {manual.content.troubleshooting.map((t: string, i: number) => (
                        <li key={i}>{t}</li>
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
  );
}
