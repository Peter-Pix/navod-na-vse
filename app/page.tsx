"use client";
import { useState, useEffect } from 'react';
import Header from '@/components/Header';
import CinematicLoader from '@/components/CinematicLoader';
import ManualView, { type ManualContent } from '@/components/ManualView';
import Link from 'next/link';
import { getErrorMessage } from '@/lib/errors';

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

interface FeaturedItem {
  id: string;
  title: string;
  votes: number;
  tags: string[];
  metadata: { marketing?: string } | null;
}

export default function Home() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [manual, setManual] = useState<GeneratedManual | null>(null);
  const [error, setError] = useState('');
  const [credits, setCredits] = useState<CreditStatus | null>(null);
  const [outlineSteps, setOutlineSteps] = useState<string[]>([]);
  const [featured, setFeatured] = useState<FeaturedItem[]>([]);

  const fetchFeatured = async () => {
    try {
      const res = await fetch('/api/feed?sort=featured&limit=6');
      if (res.ok) {
        const data = await res.json();
        setFeatured(data.feed || []);
      }
    } catch {
      // featured je volitelné
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchFeatured();
  }, []);

  const generateManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query) return;

    setLoading(true);
    setError('');
    setManual(null);
    setCredits(null);
    setOutlineSteps([]);

    try {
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
        // osnova je volitelná
      }

      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, outline: steps }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.message || 'Chyba generování');
      setManual(data);
      setCredits(data.credits);
    } catch (err: unknown) {
      setError(getErrorMessage(err) || 'Něco se pokazilo');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Header />

      <main className="flex-1">
        {/* Hero */}
        <section className="max-w-3xl mx-auto px-4 pt-16 md:pt-24 pb-12 text-center">
          <p className="eyebrow mb-4">Univerzální systém manuálů</p>
          <h1 className="headline-xl mb-4">
            Návod na <span className="text-[var(--accent-tech)]">cokoliv</span>.
            <br />
            <span className="text-[var(--text-muted)]">I na pondělí.</span>
          </h1>
          <p className="text-lg text-[var(--text-secondary)] mb-8 max-w-xl mx-auto">
            Zeptej se → dostaneš cestu → projdi ji. AI vygeneruje strukturovaný manuál
            pro konkrétní problém i abstraktní situaci.
          </p>

          <form onSubmit={generateManual} className="flex gap-2 max-w-xl mx-auto">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Co potřebuješ udělat? (router, git rebase, pondělí...)"
              className="input flex-1"
            />
            <button disabled={loading} className="btn btn-accent whitespace-nowrap">
              {loading ? 'Generuji…' : 'Generovat'}
            </button>
          </form>

          {credits && (
            <p className="mt-3 text-xs text-[var(--text-muted)]">
              Zbývá dnes:{' '}
              <span className="font-semibold text-[var(--accent-tech)]">
                {credits.remaining}/{credits.max}
              </span>{' '}
              generování
            </p>
          )}

          {error && (
            <div className="mt-4 p-4 bg-[var(--danger-soft)] border border-[var(--danger-border)] rounded-lg text-left">
              <p className="text-[var(--danger)] font-semibold text-sm">⚠️ {error}</p>
              {error.includes('limit') && (
                <a href="/pricing" className="text-sm text-[var(--accent-tech)] underline mt-1 inline-block">
                  Upgraduj na Premium →
                </a>
              )}
            </div>
          )}
        </section>

        {/* Featured paths */}
        {!loading && !manual && featured.length > 0 && (
          <section className="max-w-5xl mx-auto px-4 pb-16">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-bold tracking-tight">Prozkoumat</h2>
              <Link href="/feed" className="text-sm font-medium text-[var(--accent-tech)] hover:underline">
                Vše →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {featured.map((item) => (
                <Link key={item.id} href={`/n/${item.id}`} className="card card-hover p-5 block">
                  <h3 className="font-semibold text-[15px] leading-snug mb-2">{item.title}</h3>
                  {item.metadata?.marketing && (
                    <p className="text-sm text-[var(--text-muted)] line-clamp-2 mb-3">
                      {item.metadata.marketing}
                    </p>
                  )}
                  <div className="flex items-center gap-2 flex-wrap">
                    {item.tags?.slice(0, 3).map((tag) => (
                      <span key={tag} className="tag">#{tag}</span>
                    ))}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Loading */}
        {loading && (
          <section className="max-w-3xl mx-auto px-4 pb-16">
            <CinematicLoader query={query} steps={outlineSteps} />
          </section>
        )}

        {/* Manual result */}
        {manual && !loading && (
          <section className="max-w-3xl mx-auto px-4 pb-16 fade-in">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="md:col-span-2 card p-5 border-l-4 border-l-[var(--accent-tech)]">
                <p className="text-sm text-[var(--text-secondary)] italic">&ldquo;{manual.marketing}&rdquo;</p>
              </div>
              <div className="card p-5 border-l-4 border-l-[var(--accent-warm)] flex items-center">
                <p className="text-xs font-semibold text-[var(--text-secondary)]">📈 {manual.stats}</p>
              </div>
            </div>

            <ManualView title={manual.title} content={manual.content} tags={manual.tags} />
          </section>
        )}
      </main>
    </div>
  );
}
