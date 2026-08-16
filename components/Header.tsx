"use client";
import { useState, useEffect } from 'react';
import Link from 'next/link';
import AuthModal from './auth/AuthModal';
import UserMenu from './auth/UserMenu';

interface User {
  id: number;
  username: string;
  email: string;
  plan: string;
  isAdmin?: boolean;
}

export default function Header() {
  const [user, setUser] = useState<User | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchUser = async () => {
    try {
      const res = await fetch('/api/me', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setUser(data);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchUser();
  }, []);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    setUser(null);
    window.location.reload();
  };

  if (loading) return null;

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--surface)]/80 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto flex items-center justify-between py-3 px-4 md:px-6">
          <Link href="/" className="flex items-center gap-2 group">
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[var(--accent-tech)] to-[var(--accent-abstract)] flex items-center justify-center text-white font-black text-sm">
              N
            </span>
            <span className="text-lg font-bold tracking-tight">
              Manual na <span className="text-[var(--accent-tech)]">všecko</span>
            </span>
          </Link>

          <nav className="flex items-center gap-1 md:gap-2">
            <Link
              href="/feed"
              className="px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--bg-secondary)] rounded-lg transition-colors"
            >
              Prozkoumat
            </Link>
            <Link
              href="/archive"
              className="hidden md:block px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--bg-secondary)] rounded-lg transition-colors"
            >
              Archiv
            </Link>
            <UserMenu
              user={user}
              onLoginClick={() => setAuthOpen(true)}
              onLogout={handleLogout}
            />
          </nav>
        </div>
      </header>
      <AuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={fetchUser}
      />
    </>
  );
}
