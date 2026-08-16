"use client";
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Header from '@/components/Header';
import MarkdownRenderer from '@/components/MarkdownRenderer';
import Link from 'next/link';

// Odstraní úvodní číslo z kroku ("1. text", "1) text", "1 - text" → "text")
function cleanStep(step: string): string {
  return step.replace(/^\s*\d+[\s.)-]+\s*/, '').trim();
}

export default function NodeDetailPage() {
  const params = useParams();
  const id = params?.id as string;

  const [node, setNode] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [commentText, setCommentText] = useState('');

  useEffect(() => {
    if (id) fetchNode();
  }, [id]);

  const fetchNode = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/nodes/${id}`, { credentials: 'include' });
      if (!res.ok) throw new Error('Návod nenalezen');
      const data = await res.json();
      setNode(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (value: number) => {
    try {
      const res = await fetch('/api/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ nodeId: id, value }),
      });
      if (!res.ok) throw new Error('Hlasování selhalo');
      fetchNode();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ nodeId: id, text: commentText }),
      });
      if (!res.ok) throw new Error('Komentář se nepodařilo přidat');
      setCommentText('');
      fetchNode();
    } catch (err: any) {
      alert(err.message);
    }
  };

  if (loading) return <div className="min-h-screen bg-slate-50"><Header /><p className="p-8 text-center">Načítání...</p></div>;
  if (error || !node) return <div className="min-h-screen bg-slate-50"><Header /><p className="p-8 text-center text-red-500">⚠️ {error}</p></div>;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <Header />
      <main className="p-4 md:p-8">
        <div className="max-w-4xl mx-auto">
          <Link href="/feed" className="text-xs font-bold uppercase text-blue-600 hover:underline mb-4 inline-block">
            ← Zpět na feed
          </Link>

          <div className="flex items-start justify-between gap-4 mb-6">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <span className="px-2 py-0.5 bg-blue-600 text-white text-[10px] font-bold uppercase tracking-widest rounded">
                  Návod
                </span>
                <span className="text-xs text-slate-400 uppercase tracking-widest">
                  {new Date(node.createdAt).toLocaleDateString('cs-CZ')}
                </span>
              </div>
              <h1 className="text-3xl md:text-4xl font-black uppercase tracking-tighter leading-tight">{node.title}</h1>
              <div className="flex items-center gap-4 mt-3 text-sm text-slate-500">
                <span className="flex items-center gap-1.5">
                  <span className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-600">
                    {(node.author?.username || '?')[0].toUpperCase()}
                  </span>
                  {node.author?.username || 'neznámý'}
                </span>
                <span className="flex items-center gap-1">👁 {node.viewCount}</span>
              </div>
            </div>
            <div className="flex flex-col items-center gap-1 bg-white border-2 border-slate-900 rounded-lg px-3 py-2 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
              <button
                onClick={() => handleVote(1)}
                className={`text-xl leading-none ${node.userVote === 1 ? 'text-blue-600' : 'text-slate-400 hover:text-blue-600'}`}
                aria-label="Hlasovat pro"
              >
                ▲
              </button>
              <span className="text-lg font-black">{node.votes}</span>
              <button
                onClick={() => handleVote(-1)}
                className={`text-xl leading-none ${node.userVote === -1 ? 'text-red-600' : 'text-slate-400 hover:text-red-600'}`}
                aria-label="Hlasovat proti"
              >
                ▼
              </button>
            </div>
          </div>

          {node.metadata?.marketing && (
            <div className="p-5 bg-gradient-to-r from-blue-50 to-blue-100 border-l-4 border-blue-600 italic text-sm text-slate-700 mb-8 rounded-r-lg">
              „{node.metadata.marketing}"
            </div>
          )}

          <div className="bg-white border-2 border-slate-900 p-6 md:p-10 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] space-y-12">
            {/* Úvod */}
            <section>
              <h3 className="text-sm font-black uppercase text-slate-900 tracking-wider mb-4">Úvod</h3>
              <MarkdownRenderer content={node.content.overview} />
            </section>

            {/* Rychlý start — číslované kroky (čísla 3× menší) */}
            <section>
              <h3 className="text-sm font-black uppercase text-slate-900 tracking-wider mb-4">Rychlý start</h3>
              <div className="space-y-3">
                {node.content.quickStart.map((step: string, i: number) => (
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
              <MarkdownRenderer content={node.content.details} />
            </section>

            {/* Varování a řešení problémů */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <section className="p-5 bg-red-50 border border-red-200 rounded-xl">
                <h3 className="text-sm font-black uppercase text-red-700 tracking-wider mb-3">Varování</h3>
                <ul className="space-y-2.5 text-sm text-red-800">
                  {node.content.warnings.map((w: string, i: number) => (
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
                  {node.content.troubleshooting.map((t: string, i: number) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-green-500 mt-0.5">•</span>
                      <div className="flex-1"><MarkdownRenderer content={t} /></div>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </div>

          {/* Komentáře */}
          <div className="mt-12">
            <div className="flex items-center gap-2 mb-5">
              <span className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center text-sm">💬</span>
              <h3 className="text-lg font-black uppercase">Komentáře ({node.comments?.length || 0})</h3>
            </div>
            
            <form onSubmit={handleComment} className="mb-6 bg-white border-2 border-slate-900 rounded-xl p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
              <textarea
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Přidej komentář nebo návrh na vylepšení..."
                className="w-full p-3 border-2 border-slate-200 focus:border-blue-500 outline-none rounded-lg resize-none"
                rows={3}
              />
              <div className="flex justify-end mt-3">
                <button
                  type="submit"
                  className="px-5 py-2 bg-slate-900 text-white text-xs font-bold uppercase rounded-lg hover:bg-slate-700 transition-colors"
                >
                  Přidat komentář
                </button>
              </div>
            </form>

            <div className="space-y-4">
              {node.comments?.map((comment: any) => (
                <div key={comment.id} className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-600">
                      {(comment.author?.username || '?')[0].toUpperCase()}
                    </span>
                    <span className="text-xs font-bold text-slate-700">{comment.author?.username || 'anonym'}</span>
                    <span className="text-xs text-slate-400">• {new Date(comment.createdAt).toLocaleDateString('cs-CZ')}</span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{comment.text}</p>
                </div>
              ))}
              {(!node.comments || node.comments.length === 0) && (
                <p className="text-center text-slate-400 text-sm py-6">Zatím žádné komentáře. Buď první!</p>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
