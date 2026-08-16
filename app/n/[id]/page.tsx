"use client";
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Header from '@/components/Header';
import ManualView, { type ManualContent } from '@/components/ManualView';
import Link from 'next/link';
import { getErrorMessage } from '@/lib/errors';

interface Author {
  id: number;
  username: string;
}

interface Comment {
  id: number;
  text: string;
  createdAt: string;
  author: Author | null;
}

interface NodeDetail {
  id: string;
  title: string;
  content: ManualContent;
  metadata: { marketing?: string } | null;
  createdAt: string;
  viewCount: number;
  votes: number;
  userVote: number | null;
  author: Author | null;
  comments: Comment[];
  tags: string[];
  related: { id: string; name: string; relation: string }[];
}

export default function NodeDetailPage() {
  const params = useParams();
  const id = params?.id as string;

  const [node, setNode] = useState<NodeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [commentText, setCommentText] = useState('');
  const [commentError, setCommentError] = useState('');

  const fetchNode = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/nodes/${id}`, { credentials: 'include' });
      if (!res.ok) throw new Error('Návod nenalezen');
      const data = await res.json();
      setNode(data);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (id) fetchNode();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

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
    } catch (err: unknown) {
      setCommentError(getErrorMessage(err));
    }
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setCommentError('');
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
    } catch (err: unknown) {
      setCommentError(getErrorMessage(err));
    }
  };

  if (loading) return <div className="min-h-screen bg-[var(--bg)]"><Header /><p className="p-8 text-center text-[var(--text-muted)]">Načítání…</p></div>;
  if (error || !node) return <div className="min-h-screen bg-[var(--bg)]"><Header /><p className="p-8 text-center text-[var(--danger)]">⚠️ {error}</p></div>;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Header />
      <main className="max-w-3xl mx-auto px-4 py-8">
        <Link href="/feed" className="text-sm font-medium text-[var(--accent-tech)] hover:underline mb-6 inline-block">
          ← Zpět na prozkoumání
        </Link>

        {/* Hlavička */}
        <div className="flex items-start justify-between gap-4 mb-6">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className="tag tag-tech">Návod</span>
              <span className="text-xs text-[var(--text-muted)]">
                {new Date(node.createdAt).toLocaleDateString('cs-CZ')}
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight leading-tight">{node.title}</h1>
            <div className="flex items-center gap-4 mt-3 text-sm text-[var(--text-muted)]">
              <span className="flex items-center gap-1.5">
                <span className="w-6 h-6 rounded-full bg-[var(--bg-secondary)] flex items-center justify-center text-[10px] font-bold text-[var(--text-secondary)]">
                  {(node.author?.username || '?')[0].toUpperCase()}
                </span>
                {node.author?.username || 'anonym'}
              </span>
              <span className="flex items-center gap-1">👁 {node.viewCount}</span>
            </div>
          </div>

          <div className="flex flex-col items-center gap-1 card px-3 py-2">
            <button
              onClick={() => handleVote(1)}
              className={`text-lg leading-none ${node.userVote === 1 ? 'text-[var(--accent-tech)]' : 'text-[var(--text-muted)] hover:text-[var(--accent-tech)]'}`}
              aria-label="Hlasovat pro"
            >
              ▲
            </button>
            <span className="text-base font-bold">{node.votes}</span>
            <button
              onClick={() => handleVote(-1)}
              className={`text-lg leading-none ${node.userVote === -1 ? 'text-[var(--danger)]' : 'text-[var(--text-muted)] hover:text-[var(--danger)]'}`}
              aria-label="Hlasovat proti"
            >
              ▼
            </button>
          </div>
        </div>

        {node.metadata?.marketing && (
          <div className="card p-5 border-l-4 border-l-[var(--accent-tech)] mb-6">
            <p className="text-sm text-[var(--text-secondary)] italic">&ldquo;{node.metadata.marketing}&rdquo;</p>
          </div>
        )}

        <ManualView title={node.title} content={node.content} tags={node.tags} />

        {/* Související */}
        {node.related && node.related.length > 0 && (
          <div className="card p-5 mt-6">
            <h3 className="manual-section-title">Související cesty</h3>
            <div className="flex flex-wrap gap-2">
              {node.related.map((r) => (
                <Link
                  key={r.id}
                  href={`/n/${r.id}`}
                  className="tag tag-tech hover:opacity-80 transition-opacity"
                >
                  {r.name}
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Komentáře */}
        <div className="mt-10">
          <h3 className="text-lg font-bold mb-4">Komentáře ({node.comments?.length || 0})</h3>

          <form onSubmit={handleComment} className="card p-4 mb-6">
            <textarea
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Přidej komentář nebo návrh na vylepšení…"
              className="input resize-none"
              rows={3}
            />
            {commentError && <p className="text-[var(--danger)] text-xs mt-2">⚠️ {commentError}</p>}
            <div className="flex justify-end mt-3">
              <button type="submit" className="btn btn-primary text-sm">
                Přidat komentář
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {node.comments?.map((comment) => (
              <div key={comment.id} className="card p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-6 h-6 rounded-full bg-[var(--bg-secondary)] flex items-center justify-center text-[10px] font-bold text-[var(--text-secondary)]">
                    {(comment.author?.username || '?')[0].toUpperCase()}
                  </span>
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    {comment.author?.username || 'anonym'}
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">
                    • {new Date(comment.createdAt).toLocaleDateString('cs-CZ')}
                  </span>
                </div>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{comment.text}</p>
              </div>
            ))}
            {(!node.comments || node.comments.length === 0) && (
              <p className="text-center text-[var(--text-muted)] text-sm py-6">Zatím žádné komentáře. Buď první!</p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
