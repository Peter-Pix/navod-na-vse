"use client";
import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import Link from 'next/link';
import { getErrorMessage } from '@/lib/errors';

interface AdminStats {
  nodes: number;
  manuals: number;
  users: number;
  edges: number;
  comments: number;
  votes: number;
}

interface ManualItem {
  id: string;
  title: string;
  score: number;
  votes: number;
  createdAt: string;
}

export default function AdminPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [manuals, setManuals] = useState<ManualItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const statsRes = await fetch('/api/admin', { credentials: 'include' });
      if (statsRes.status === 403) {
        setIsAdmin(false);
        setError('Nemáte oprávnění pro přístup k administraci.');
        return;
      }
      setIsAdmin(true);
      const statsData = await statsRes.json();
      setStats(statsData.stats);

      const feedRes = await fetch('/api/feed?sort=newest&limit=100', { credentials: 'include' });
      const feedData = await feedRes.json();
      setManuals(feedData.feed || []);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchData();
  }, []);

  const handleDelete = async (id: string) => {
    if (!window.confirm('Opravdu smazat tento manuál?')) return;
    try {
      const res = await fetch(`/api/nodes/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Smazání selhalo');
      fetchData();
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    }
  };

  if (loading) return <div className="min-h-screen bg-[var(--bg)]"><Header /><p className="p-8 text-center text-[var(--text-muted)]">Načítání…</p></div>;

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
        <Header />
        <main className="max-w-2xl mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold mb-4">Přístup odepřen</h1>
          <p className="text-[var(--text-secondary)] mb-6">{error || 'Pro přístup k administraci se musíte přihlásit jako admin.'}</p>
          <Link href="/" className="btn btn-primary">Zpět na hlavní stránku</Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Header />
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold tracking-tight">Administrace</h1>
          <Link href="/" className="text-sm font-medium text-[var(--accent-tech)] hover:underline">← Zpět</Link>
        </div>

        {error && <p className="text-[var(--danger)] mb-4">⚠️ {error}</p>}

        {/* Statistiky */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
            {[
              { label: 'Uzly', value: stats.nodes },
              { label: 'Manuály', value: stats.manuals },
              { label: 'Uživatelé', value: stats.users },
              { label: 'Vztahy', value: stats.edges },
              { label: 'Komentáře', value: stats.comments },
              { label: 'Hlasy', value: stats.votes },
            ].map((s) => (
              <div key={s.label} className="card p-4">
                <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider">{s.label}</p>
                <p className="text-2xl font-bold">{s.value}</p>
              </div>
            ))}
          </div>
        )}

        {/* Seznam manuálů */}
        <h2 className="text-lg font-bold mb-4">Manuály ({manuals.length})</h2>
        <div className="space-y-2">
          {manuals.map((m) => (
            <div key={m.id} className="card p-4 flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <Link href={`/n/${m.id}`} className="font-medium hover:text-[var(--accent-tech)] truncate block">
                  {m.title}
                </Link>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  score {m.score} • ▲ {m.votes} • {new Date(m.createdAt).toLocaleDateString('cs-CZ')}
                </p>
              </div>
              <button
                onClick={() => handleDelete(m.id)}
                className="text-sm text-[var(--danger)] hover:underline whitespace-nowrap"
              >
                Smazat
              </button>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
