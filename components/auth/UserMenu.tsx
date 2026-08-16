"use client";
import { useState } from 'react';

interface UserMenuProps {
  user: { id: number; username: string; email: string; plan: string } | null;
  onLoginClick: () => void;
  onLogout: () => void;
}

export default function UserMenu({ user, onLoginClick, onLogout }: UserMenuProps) {
  const [open, setOpen] = useState(false);

  if (!user) {
    return (
      <button
        onClick={onLoginClick}
        className="px-4 py-2 bg-slate-900 text-white text-xs font-bold uppercase tracking-widest hover:bg-slate-700 transition-all"
      >
        Přihlásit se
      </button>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-4 py-2 bg-blue-100 border-2 border-slate-900 text-xs font-bold uppercase"
      >
        👤 {user.username}
        {user.plan === 'premium' && <span className="text-yellow-600">★</span>}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-48 bg-white border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] z-50">
          <div className="p-3 border-b border-slate-200">
            <p className="font-bold text-sm">{user.username}</p>
            <p className="text-xs text-slate-500">{user.email}</p>
            <p className="text-[10px] uppercase mt-1 text-blue-600 font-bold">{user.plan} plan</p>
          </div>
          <a href="/feed" className="block p-3 text-sm hover:bg-slate-100">Procházet feed</a>
          <button
            onClick={() => { onLogout(); setOpen(false); }}
            className="w-full text-left p-3 text-sm text-red-600 hover:bg-red-50"
          >
            Odhlásit se
          </button>
        </div>
      )}
    </div>
  );
}
