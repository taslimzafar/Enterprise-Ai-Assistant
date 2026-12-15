"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, ArrowRight, Bot, CheckCircle2, FileText, RefreshCw, ShieldCheck, Sparkles, Users, Workflow } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/api";

type DashboardData = {
  members?: number;
  documents?: number;
  requests?: number;
  workflows?: number;
};

export default function DashboardPage() {
  const { user, activeOrganization } = useAuth();
  const [stats, setStats] = useState<DashboardData>({});
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let current = true;
    async function loadDashboard() {
      if (!activeOrganization) {
        setStats({});
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      setHasError(false);
      const orgId = activeOrganization.id;
      const results = await Promise.allSettled([
        api.get<unknown[]>(`/organizations/${orgId}/members`),
        api.get<unknown[]>("/documents", { params: { org_id: orgId } }),
        api.get<unknown[]>("/conversations", { params: { org_id: orgId } }),
        api.get<{ total: number }>("/workflows", { params: { org_id: orgId } }),
      ]);
      if (!current) return;
      const [members, documents, conversations, workflows] = results;
      setStats({
        members: members.status === "fulfilled" ? members.value.data.length : undefined,
        documents: documents.status === "fulfilled" ? documents.value.data.length : undefined,
        requests: conversations.status === "fulfilled" ? conversations.value.data.length : undefined,
        workflows: workflows.status === "fulfilled" ? workflows.value.data.total : undefined,
      });
      setHasError(results.some((result) => result.status === "rejected"));
      setIsLoading(false);
    }
    void loadDashboard();
    return () => { current = false; };
  }, [activeOrganization]);

  const cards = [
    { label: "Organization members", value: stats.members, icon: Users, href: activeOrganization ? `/organizations/${activeOrganization.id}/members` : "/organizations", iconClass: "bg-indigo-50 text-indigo-700", caption: "People in your workspace" },
    { label: "Knowledge documents", value: stats.documents, icon: FileText, href: "/documents", iconClass: "bg-cyan-50 text-cyan-700", caption: "Available to your assistant" },
    { label: "Your conversations", value: stats.requests, icon: Bot, href: "/assistant", iconClass: "bg-violet-50 text-violet-700", caption: "Saved in this workspace" },
    { label: "Workflow definitions", value: stats.workflows, icon: Workflow, href: "/workflows", iconClass: "bg-amber-50 text-amber-700", caption: "Ready to run in this workspace" },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <section className="relative isolate overflow-hidden rounded-[28px] bg-[#171c35] px-6 py-8 text-white shadow-xl shadow-indigo-950/10 sm:px-9 sm:py-10">
        <div className="absolute -right-10 -top-24 -z-10 h-72 w-72 rounded-full bg-indigo-500/30 blur-3xl" />
        <div className="absolute bottom-[-9rem] right-[22%] -z-10 h-64 w-64 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="flex flex-col justify-between gap-7 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-medium text-indigo-100"><Sparkles className="h-3.5 w-3.5" /> {process.env.NEXT_PUBLIC_LOCAL_MODE === '1' ? 'Local workspace / Document search' : 'Knowledge workspace'}</div>
            <p className="text-sm text-slate-300">{activeOrganization?.name || "Your workspace"}</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-[38px]">Good to see you, {(user?.full_name || user?.email || "there").split(" ")[0]}.</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">Upload a document, ask a question and check the passages behind each answer.</p>
          </div>
          <Link href="/assistant" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-indigo-950 shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:bg-indigo-50 focus:outline-none focus:ring-4 focus:ring-white/25"><Bot className="h-4 w-4" /> Open assistant <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>

      {!activeOrganization ? (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <Users className="mx-auto h-8 w-8 text-slate-400" />
          <h2 className="mt-3 text-lg font-semibold text-slate-900">Choose a workspace to get started</h2>
          <p className="mt-1 text-sm text-slate-500">Create or select an organization to view its knowledge and activity.</p>
          <Link href="/organizations" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">View organizations <ArrowRight className="h-4 w-4" /></Link>
        </section>
      ) : (
        <>
          <section aria-label="Workspace overview" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map(({ label, value, icon: Icon, href, iconClass, caption }) => (
              <Link key={label} href={href} className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-900/[0.02] transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-950/[0.06]">
                <div className="flex items-start justify-between"><span className={`grid h-10 w-10 place-items-center rounded-xl ${iconClass}`}><Icon className="h-[18px] w-[18px]" /></span><ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-600" /></div>
                <p className="mt-5 text-[13px] font-medium text-slate-500">{label}</p>
                <div className="mt-1 flex items-end justify-between gap-2"><p className="text-3xl font-semibold tracking-tight text-slate-900">{isLoading ? <span className="inline-block h-8 w-14 animate-pulse rounded-md bg-slate-100" /> : value === undefined ? "—" : value.toLocaleString()}</p><span className="pb-1 text-[11px] text-slate-400">{caption}</span></div>
              </Link>
            ))}
          </section>

          {hasError && <div role="status" className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"><span>Some workspace metrics could not be loaded. Values shown as a dash may require access or a healthy API.</span><button className="inline-flex shrink-0 items-center gap-1.5 font-semibold hover:text-amber-700" onClick={() => window.location.reload()}><RefreshCw className="h-3.5 w-3.5" /> Retry</button></div>}

          <section className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm shadow-slate-900/[0.02] sm:p-7">
              <div className="flex items-center justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-indigo-600">Quick actions</p><h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-900">Your workspace tools</h2></div><Activity className="h-5 w-5 text-slate-300" /></div>
              <div className="mt-5 divide-y divide-slate-100">
                <Link href="/documents" className="group flex items-center gap-4 py-4 first:pt-0"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cyan-50 text-cyan-700"><FileText className="h-[18px] w-[18px]" /></span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-slate-800">Build your knowledge base</span><span className="mt-1 block text-xs text-slate-500">Add policies, guides, and reference files.</span></span><ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-600" /></Link>
                <Link href="/workflows" className="group flex items-center gap-4 py-4"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-700"><Workflow className="h-[18px] w-[18px]" /></span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-slate-800">Automate repeatable work</span><span className="mt-1 block text-xs text-slate-500">Create workflows with approvals and tools.</span></span><ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-600" /></Link>
                <Link href="/approvals" className="group flex items-center gap-4 py-4 last:pb-0"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><ShieldCheck className="h-[18px] w-[18px]" /></span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-slate-800">Review sensitive actions</span><span className="mt-1 block text-xs text-slate-500">Keep people in control of agent decisions.</span></span><ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-600" /></Link>
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm shadow-slate-900/[0.02] sm:p-7">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-700">Built for trust</p><h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-900">Grounded and governed</h2>
              <p className="mt-3 text-sm leading-6 text-slate-500">Answers can cite your indexed documents, while sensitive actions can pause for human approval.</p>
              <div className="mt-6 space-y-3">
                <div className="flex items-center gap-3 rounded-xl bg-emerald-50/70 px-3.5 py-3"><CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" /><span className="text-xs font-medium text-slate-700">Organization scoped knowledge access</span></div>
                <div className="flex items-center gap-3 rounded-xl bg-indigo-50/70 px-3.5 py-3"><ShieldCheck className="h-4 w-4 shrink-0 text-indigo-600" /><span className="text-xs font-medium text-slate-700">Role based permissions and review controls</span></div>
              </div>
              <Link href="/observability" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 hover:text-indigo-900">Explore observability <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
