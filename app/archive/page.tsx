"use client";
import { useState, useEffect } from 'react';
import Link from 'next/link';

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
  }, [search, selectedTag]);

  const filtered = manuals.filter((m) => {
    const q = search.toLowerCase();
    const matchesSearch = !q || m.title.toLowerCase().includes(q);
    const matchesTag = !selectedTag || m.tags.includes(selectedTag);
    return matchesSearch && matchesTag;
  });

  const allTags = Array.from(new Set(manuals.flatMap((m) => m.tags)));

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 p-4 md:p-8 font-mono">
      <div className="max-w-4xl mx-auto">
        <header className="mb-12 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-black uppercase tracking-tighter">
              Archiv <span className="text-blue-600">Vědění</span>
            </h1>
            <p className="text-slate-500 uppercase text-xs tracking-widest">Universal Manuals Database</p>
          </div>
          <Link href="/" className="text-xs font-bold uppercase underline hover:text-blue-600">
            ← Zpět k generátoru
          </Link>
        </header>

        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Hledej v archivu..."
            className="flex-1 p-4 bg-white border-2 border-slate-300 outline-none shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
          />
          <select 
            value={selectedTag} 
            onChange={(e) => setSelectedTag(e.target.value)}
            className="p-4 bg-white border-2 border-slate-300 outline-none shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
          >
            <option value="">Všechny tagy</option>
            {allTags.map(tag => (
              <option key={tag} value={tag}>{tag}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="text-center py-12 uppercase font-bold animate-pulse">Načítám moudrosti...</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map(m => (
              <Link key={m.id} href={`/n/${m.id}`} className="group">
                <div className="p-6 bg-white border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] group-hover:translate-x-1 group-hover:translate-y-1 group-hover:shadow-none transition-all">
                  <div className="flex flex-wrap gap-1 mb-3">
                    {m.tags.map((t: string) => (
                      <span key={t} className="px-1 py-0 text-[8px] font-bold uppercase bg-slate-200 rounded">{t}</span>
                    ))}
                  </div>
                  <h3 className="text-xl font-black uppercase mb-2 group-hover:text-blue-600">{m.title}</h3>
                  <p className="text-sm text-slate-600 line-clamp-2 mb-4">{m.metadata?.marketing || ''}</p>
                  <div className="text-[10px] font-bold uppercase text-slate-400">
                    Sestaveno: {new Date(m.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
        {!loading && filtered.length === 0 && (
          <p className="text-center py-12 text-slate-400 uppercase">Žádné návody nenalezeny.</p>
        )}
      </div>
    </main>
  );
}
