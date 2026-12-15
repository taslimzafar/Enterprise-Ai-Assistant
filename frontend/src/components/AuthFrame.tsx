import { BrainCircuit, Files, MessagesSquare, Workflow } from "lucide-react";
import type { ReactNode } from "react";

export default function AuthFrame({ register, children }: { register: boolean; children: ReactNode }) {
  return (
    <main className="grid min-h-dvh bg-white lg:grid-cols-[1.05fr_1fr]">
      <section className="auth-art relative isolate flex flex-col justify-between overflow-hidden p-7 text-white lg:p-[7vw]">
        <div className="flex items-center gap-3 text-xl font-semibold tracking-tight">
          <BrainCircuit className="size-10 rounded-xl bg-indigo-500 p-2"/> Enterprise AI
        </div>
        <div className="my-12 hidden max-w-lg lg:block">
          <div className="mb-8 flex items-center gap-4 text-indigo-100" aria-hidden="true">
            {[Files, MessagesSquare, Workflow].map((Icon,i) => <div key={i} className="flex items-center gap-4">
              {i > 0 && <span className="w-8 border-t border-dashed border-indigo-300/60"/>}
              <Icon className="size-14 rounded-2xl border border-white/20 bg-white/10 p-3.5"/>
            </div>)}
          </div>
          <h1 className="text-[clamp(2.4rem,4vw,4.5rem)] leading-[1.08] font-semibold tracking-[-0.05em]">From documents<br/>to <span className="text-teal-200">answers.</span></h1>
          <p className="mt-6 max-w-sm text-lg leading-8 text-indigo-100">Search your team's files, check the sources and turn repeat tasks into workflows.</p>
        </div>
        <p className="hidden text-sm text-indigo-200 lg:block">Enterprise AI &nbsp; / &nbsp; Knowledge workspace</p>
      </section>
      <section className="flex items-center justify-center px-7 py-10 sm:px-12">
        <div className="w-full max-w-sm">
          <h2 className="text-3xl font-semibold tracking-tight text-slate-950">{register ? "Create your account" : "Welcome back"}</h2>
          <p className="mt-2 mb-8 text-sm text-slate-600">{register ? "Set up your personal workspace to get started." : "Sign in to your knowledge workspace."}</p>
          {children}
        </div>
      </section>
    </main>
  );
}
