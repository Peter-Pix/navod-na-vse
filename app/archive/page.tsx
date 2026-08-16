"use client";
import { useState, useEffect } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';

interface FeedItem {
  id: string;
  title: string;
  metadata: { marketing?: string } | null;
  createdAt: string;
  score: number;
  votes: number;
  tags: string[];
}

export default function ArchivePage() {
  const [manuals, setManuals] = useState<FeedItem[]>([]);
  const [search, setSearch] = useState('');
  const [selectedTag, setSelectedTag] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchManuals() {
      setLoading(true);
      try {
        const res = await fetch(`/api/feed?sort=newest&limit=100`);
        const data = await res.json();
        setManuals(data.feed || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchManuals();
  }, []);

  const filtered = manuals.filter((m) => {
    const q = search.toLowerCase();
    const matchesSearch = !q || m.title.toLowerCase().includes(q);
    const matchesTag = !selectedTag || m.tags.includes(selectedTag);
    return matchesSearch && matchesTag;
  });

  const allTags = Array.from(new Set(manuals.flatMap((m) => m.tags))).sort();

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Header />
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold tracking-tight">Archiv</h1>
          <Link href="/" className="text-sm font-medium text-[var(--accent-tech)] hover:underline">
            ← Zpět
          </Link>
        </div>

        <div className="flex flex-col md:flex-row gap-3 mb-6">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Hledat v archivu…"
            className="input flex-1"
          />
          <select
            value={selectedTag}
            onChange={(e) => setSelectedTag(e.target.value)}
            className="input md:w-48"
          >
            <option value="">Všechny tagy</option>
            {allTags.map((tag) => (
              <option key={tag} value={tag}>{tag}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="text-center text-[var(--text-muted)] py-12">Načítám…</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((m) => (
              <Link key={m.id} href={`/n/${m.id}`} className="card card-hover p-5 block">
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {m.tags.slice(0, 3).map((t) => (
                    <span key={t} className="tag">#{t}</span>
                  ))}
                </div>
                <h3 className="font-semibold text-[15px] leading-snug mb-2">{m.title}</h3>
                {m.metadata?.marketing && (
                  <p className="text-sm text-[var(--text-muted)] line-clamp-2 mb-3">{m.metadata.marketing}</p>
                )}
                <div className="text-xs text-[var(--text-muted)]">
                  {new Date(m.createdAt).toLocaleDateString('cs-CZ')}
                </div>
              </Link>
            ))}
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <p className="text-center text-[var(--text-muted)] py-12">Žádné návody nenalezeny.</p>
        )}
      </main>
    </div>
  );
}
