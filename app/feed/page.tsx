"use client";
import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import Link from 'next/link';

interface FeedItem {
  id: string;
  title: string;
  metadata: any;
  createdAt: string;
  votes: number;
  userVote: number | null;
  author: { id: number; username: string } | null;
}

export default function FeedPage() {
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchFeed();
  }, [sort]);

  const fetchFeed = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/feed?sort=${sort}`, { credentials: 'include' });
      if (!res.ok) throw new Error('Chyba při načítání feedu');
      const data = await res.json();
      setFeed(data.feed);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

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
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <Header />
      <main className="p-4 md:p-8">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
            <h1 className="text-3xl md:text-4xl font-black uppercase tracking-tighter">
              Veřejný feed
            </h1>
            <div className="flex gap-2">
              {['newest', 'best', 'featured'].map((s) => (
                <button
                  key={s}
                  onClick={() => setSort(s)}
                  className={`px-3 py-2 text-xs font-bold uppercase tracking-wider border-2 border-slate-900 ${
                    sort === s ? 'bg-blue-600 text-white' : 'bg-white hover:bg-slate-100'
                  }`}
                >
                  {s === 'newest' ? 'Nejnovější' : s === 'best' ? 'Nejlepší' : 'Featured'}
                </button>
              ))}
            </div>
          </div>

          {loading && <p className="text-center text-slate-500">Načítání...</p>}
          {error && <p className="text-red-500">⚠️ {error}</p>}

          <div className="grid gap-4">
            {feed.map((item) => (
              <div
                key={item.id}
                className="bg-white border-2 border-slate-900 p-5 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <Link href={`/n/${item.id}`} className="block group">
                      <h2 className="text-xl font-black uppercase group-hover:text-blue-600 transition-colors">
                        {item.title}
                      </h2>
                    </Link>
                    <p className="text-xs text-slate-500 mt-1">
                      od {item.author?.username || 'anonym'} • {new Date(item.createdAt).toLocaleDateString('cs-CZ')}
                    </p>
                    {item.metadata?.marketing && (
                      <p className="text-sm text-slate-600 mt-2 italic">„{item.metadata.marketing}"</p>
                    )}
                  </div>

                  <div className="flex flex-col items-center gap-1">
                    <button
                      onClick={() => handleVote(item.id, 1)}
                      className={`text-lg leading-none ${item.userVote === 1 ? 'text-blue-600' : 'text-slate-400 hover:text-blue-600'}`}
                    >
                      ▲
                    </button>
                    <span className="text-sm font-black">{item.votes}</span>
                    <button
                      onClick={() => handleVote(item.id, -1)}
                      className={`text-lg leading-none ${item.userVote === -1 ? 'text-red-600' : 'text-slate-400 hover:text-red-600'}`}
                    >
                      ▼
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
