"use client";
import { useState } from 'react';
import Link from 'next/link';

interface UserMenuProps {
  user: { id: number; username: string; email: string; plan: string; isAdmin?: boolean } | null;
  onLoginClick: () => void;
  onLogout: () => void;
}

export default function UserMenu({ user, onLoginClick, onLogout }: UserMenuProps) {
  const [open, setOpen] = useState(false);

  if (!user) {
    return (
      <button onClick={onLoginClick} className="btn btn-primary text-sm px-4 py-2">
        Přihlásit se
      </button>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] transition-colors"
      >
        <span className="w-6 h-6 rounded-full bg-[var(--accent-tech)] text-white flex items-center justify-center text-xs font-bold">
          {user.username[0].toUpperCase()}
        </span>
        {user.username}
        {user.plan === 'premium' && <span className="text-[var(--accent-warm)]">★</span>}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-56 card shadow-[var(--shadow-lg)] z-50 overflow-hidden">
          <div className="p-3 border-b border-[var(--border)]">
            <p className="font-semibold text-sm">{user.username}</p>
            <p className="text-xs text-[var(--text-muted)]">{user.email}</p>
            <p className="text-[10px] uppercase mt-1 text-[var(--accent-tech)] font-semibold">{user.plan} plan</p>
          </div>
          <Link href="/feed" className="block p-3 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]">
            Prozkoumat
          </Link>
          {user.isAdmin && (
            <Link href="/admin" className="block p-3 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]">
              Administrace
            </Link>
          )}
          <button
            onClick={() => { onLogout(); setOpen(false); }}
            className="w-full text-left p-3 text-sm text-[var(--danger)] hover:bg-[var(--danger-soft)]"
          >
            Odhlásit se
          </button>
        </div>
      )}
    </div>
  );
}
