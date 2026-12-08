"use client";

import { useAuth } from '@/context/AuthContext';
import { LogOut, User as UserIcon, Menu } from 'lucide-react';
import Link from 'next/link';

export default function TopNav({ onMenuClick }: { onMenuClick: () => void }) {
  const { user, activeOrganization, organizations, setActiveOrganization, logout } = useAuth();

  if (!user) return null;

  return (
    <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button onClick={onMenuClick} aria-label="Open navigation" className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"><Menu className="h-5 w-5" /></button>
        {organizations.length > 0 && (
          <select 
            aria-label="Current organization"
            className="block max-w-[48vw] rounded-xl border border-slate-200 bg-slate-50 py-2 pl-3 pr-8 text-sm font-medium text-slate-700 shadow-sm outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 sm:max-w-[260px]"
            value={activeOrganization?.id || ''}
            onChange={(e) => {
              const org = organizations.find(o => o.id === e.target.value);
              if (org) setActiveOrganization(org);
            }}
          >
            {organizations.map(org => (
              <option key={org.id} value={org.id}>
                {org.name}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <span className="hidden h-9 w-9 place-items-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700 sm:grid">{(user.full_name || user.email).slice(0, 1).toUpperCase()}</span>
        <span className="hidden max-w-40 truncate text-sm font-medium text-slate-700 md:block">{user.full_name || user.email}</span>
        
        <div className="relative flex items-center gap-2 border-l pl-4 border-slate-200">
          <Link href="/settings" aria-label="Settings" className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800">
             <UserIcon className="h-[18px] w-[18px]" />
          </Link>
          <button 
            onClick={() => logout()}
            className="rounded-xl p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
            title="Log out"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
