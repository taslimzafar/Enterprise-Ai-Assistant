"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  Building2, 
  Users, 
  FileText, 
  Bot, 
  Settings,
  Workflow,
  ShieldCheck,
  CheckSquare,
  Activity,
  BrainCircuit,
  X,
} from 'lucide-react';

import { useAuth } from '@/context/AuthContext';

export default function Sidebar({ mobileOpen, onNavigate }: { mobileOpen: boolean; onNavigate: () => void }) {
  const pathname = usePathname();
  const { activeOrganization } = useAuth();

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Organizations', href: '/organizations', icon: Building2 },
    { name: 'Members', href: activeOrganization ? `/organizations/${activeOrganization.id}/members` : '/organizations', icon: Users },
    { name: 'Documents', href: '/documents', icon: FileText },
    { name: 'AI Assistant', href: '/assistant', icon: Bot },
    { name: 'Approvals', href: '/approvals', icon: ShieldCheck },
    { name: 'Workflows', href: '/workflows', icon: Workflow },
    { name: 'Evaluations', href: '/evaluations', icon: CheckSquare },
    { name: 'Observability', href: '/observability', icon: Activity },
    { name: 'Settings', href: '/settings', icon: Settings },
  ];

  return (
    <aside className={`fixed inset-y-0 left-0 z-40 flex w-[min(18rem,86vw)] flex-col border-r border-slate-800 bg-[#111827] text-white shadow-2xl transition-transform duration-200 lg:sticky lg:top-0 lg:z-20 lg:h-screen lg:w-64 lg:shrink-0 lg:translate-x-0 lg:shadow-none ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-white/10 px-5">
        <Link href="/dashboard" onClick={onNavigate} className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-500 text-white shadow-lg shadow-indigo-950/30"><BrainCircuit className="h-5 w-5" /></span>
          <span><span className="block text-sm font-semibold tracking-tight">Enterprise AI</span><span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[0.18em] text-slate-400">Knowledge workspace</span></span>
        </Link>
        <button className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden" onClick={onNavigate} aria-label="Close navigation"><X className="h-5 w-5" /></button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 py-5">
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Workspace</p>
        <nav aria-label="Main navigation" className="flex-1 space-y-1">
          {navigation.map((item) => {
            const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={onNavigate}
                aria-current={isActive ? 'page' : undefined}
                className={`
                  group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors
                  ${isActive 
                    ? 'bg-indigo-500/15 text-white ring-1 ring-inset ring-indigo-400/20'
                    : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'}
                `}
              >
                <item.icon
                  className={`
                    h-[18px] w-[18px] flex-shrink-0
                    ${isActive ? 'text-indigo-300' : 'text-slate-500 group-hover:text-slate-200'}
                  `}
                  aria-hidden="true"
                />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="border-t border-white/10 px-4 py-4 text-[11px] text-slate-500"><span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Private organization workspace</span></div>
    </aside>
  );
}
