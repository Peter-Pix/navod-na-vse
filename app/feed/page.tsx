"use client";
import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import Link from 'next/link';
import { getErrorMessage } from '@/lib/errors';

interface FeedItem {
  id: string;
  title: string;
  metadata: { marketing?: string } | null;
  createdAt: string;
  votes: number;
  userVote: number | null;
  author: { id: number; username: string } | null;
  tags: string[];
}

export default function FeedPage() {
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchFeed = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/feed?sort=${sort}`, { credentials: 'include' });
      if (!res.ok) throw new Error('Chyba při načítání feedu');
      const data = await res.json();
      setFeed(data.feed);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchFeed();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sort]);

  const handleVote = async (nodeId: string, value: number) => {
    try {
      const res = await fetch('/api/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ nodeId, value }),
      });
      if (!res.ok) throw new Error('Hlasování selhalo');
      fetchFeed();
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    }
  };

  const sortOptions = [
    { key: 'newest', label: 'Nejnovější' },
    { key: 'best', label: 'Nejlepší' },
    { key: 'featured', label: 'Doporučené' },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Header />
      <main className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
          <h1 className="text-2xl font-bold tracking-tight">Prozkoumat</h1>
          <div className="flex gap-1 bg-[var(--bg-secondary)] p-1 rounded-lg">
            {sortOptions.map((s) => (
              <button
                key={s.key}
                onClick={() => setSort(s.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  sort === s.key
                    ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {loading && <p className="text-center text-[var(--text-muted)] py-8">Načítání…</p>}
        {error && <p className="text-[var(--danger)]">⚠️ {error}</p>}

        <div className="space-y-3">
          {feed.map((item) => (
            <div key={item.id} className="card card-hover p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <Link href={`/n/${item.id}`} className="block group">
                    <h2 className="text-lg font-semibold group-hover:text-[var(--accent-tech)] transition-colors">
                      {item.title}
                    </h2>
                  </Link>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    od {item.author?.username || 'anonym'} • {new Date(item.createdAt).toLocaleDateString('cs-CZ')}
                  </p>
                  {item.metadata?.marketing && (
                    <p className="text-sm text-[var(--text-secondary)] mt-2 line-clamp-2">
                      {item.metadata.marketing}
                    </p>
                  )}
                  {item.tags && item.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {item.tags.slice(0, 4).map((tag) => (
                        <span key={tag} className="tag">#{tag}</span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-center gap-1">
                  <button
                    onClick={() => handleVote(item.id, 1)}
                    className={`text-base leading-none ${item.userVote === 1 ? 'text-[var(--accent-tech)]' : 'text-[var(--text-muted)] hover:text-[var(--accent-tech)]'}`}
                  >
                    ▲
                  </button>
                  <span className="text-sm font-bold">{item.votes}</span>
                  <button
                    onClick={() => handleVote(item.id, -1)}
                    className={`text-base leading-none ${item.userVote === -1 ? 'text-[var(--danger)]' : 'text-[var(--text-muted)] hover:text-[var(--danger)]'}`}
                  >
                    ▼
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {!loading && feed.length === 0 && (
          <p className="text-center text-[var(--text-muted)] py-12">Zatím žádné návody.</p>
        )}
      </main>
    </div>
  );
}
