"use client";
import { useState, useEffect } from 'react';
import AuthModal from './auth/AuthModal';
import UserMenu from './auth/UserMenu';

interface User {
  id: number;
  username: string;
  email: string;
  plan: string;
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
      <header className="flex items-center justify-between py-4 px-4 md:px-8 border-b-2 border-slate-900 bg-white">
        <a href="/" className="text-xl md:text-2xl font-black uppercase tracking-tighter">
          Návod na <span className="text-blue-600">Vše</span>
        </a>
        <nav className="flex items-center gap-4">
          <a href="/feed" className="hidden md:block text-xs font-bold uppercase tracking-widest hover:text-blue-600">
            Feed
          </a>
          <UserMenu
            user={user}
            onLoginClick={() => setAuthOpen(true)}
            onLogout={handleLogout}
          />
        </nav>
      </header>
      <AuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={fetchUser}
      />
    </>
  );
}
