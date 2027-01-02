import { Link } from 'react-router-dom';
import {
  ArrowRight,
  FileBarChart2,
  FolderGit2,
  GitBranch,
  Layers,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../hooks/useAuth';

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/[0.06]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[-160px] left-1/2 -translate-x-1/2 h-[420px] w-[760px] rounded-full bg-gradient-to-r from-blue-600/14 via-violet-600/10 to-cyan-500/10 blur-3xl"
        />
        <div className="relative max-w-6xl mx-auto px-6 py-24 lg:py-32 text-center space-y-7">
          <h1 className="mx-auto max-w-3xl text-[clamp(2.3rem,4.8vw,3.75rem)] font-semibold leading-[1.08] tracking-tight text-white text-balance">
            Understand any GitHub codebase in minutes.
          </h1>
          <p className="mx-auto max-w-2xl text-base sm:text-lg text-slate-400 leading-relaxed">
            Paste a public GitHub URL to organize repository structure, track analysis reports, and keep repository-aware notes and questions in one calm developer workspace.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link to={user ? '/dashboard' : '/register'}>
              <Button size="lg">
                {user ? 'Go to Dashboard' : 'Start Free'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
            {!user && (
              <Link to="/login">
                <Button variant="secondary" size="lg">
                  Sign in
                </Button>
              </Link>
            )}
          </div>

          {/* Product Preview Frame */}
          <div className="mx-auto max-w-4xl pt-10 text-left">
            <div className="rounded-2xl bg-[#10131b] border border-white/[0.09] shadow-[0_32px_90px_rgba(0,0,0,0.65)] overflow-hidden">
              <div className="h-11 px-4 border-b border-white/[0.06] flex items-center justify-between bg-[#0d1017]">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <GitBranch className="h-3.5 w-3.5 text-blue-400" />
                  <span className="font-mono text-slate-300">vercel / next.js</span>
                </div>
                <span className="text-xs text-cyan-300">Analysis Report</span>
              </div>
              <div className="p-6 grid sm:grid-cols-3 gap-5">
                <div className="sm:col-span-2 space-y-4">
                  <div className="flex flex-wrap items-center gap-5 border-b border-white/[0.06] pb-3 text-xs">
                    <span className="text-white font-medium">Overview</span>
                    <span className="text-slate-500">Technologies</span>
                    <span className="text-slate-500">Architecture</span>
                    <span className="text-slate-500">API Routes</span>
                    <span className="text-slate-500">Getting Started</span>
                  </div>
                  <div className="space-y-2.5">
                    <div className="h-3.5 w-3/4 rounded bg-white/[0.07]" />
                    <div className="h-3.5 w-full rounded bg-white/[0.05]" />
                    <div className="h-3.5 w-5/6 rounded bg-white/[0.05]" />
                  </div>
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="rounded-lg bg-white/[0.025] border border-white/[0.06] p-3">
                      <p className="text-[11px] text-slate-500">Frontend layer</p>
                      <p className="mt-1 text-xs font-medium text-slate-200">React &amp; App Router</p>
                    </div>
                    <div className="rounded-lg bg-white/[0.025] border border-white/[0.06] p-3">
                      <p className="text-[11px] text-slate-500">Structure</p>
                      <p className="mt-1 text-xs font-medium text-slate-200">Monorepo packages</p>
                    </div>
                  </div>
                </div>
                <div className="rounded-xl bg-[#0c0e14] border border-white/[0.06] p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
                    <Sparkles className="h-3.5 w-3.5 text-violet-400" />
                    AI Assistant
                  </div>
                  <div className="rounded-lg bg-blue-600/20 border border-blue-500/20 px-3 py-2 text-[11px] text-slate-200">
                    Where are routes registered and configured?
                  </div>
                  <div className="rounded-lg bg-white/[0.04] border border-white/[0.06] px-3 py-2 text-[11px] text-slate-400 leading-relaxed">
                    Check <span className="font-mono text-cyan-300">src/routes/</span> for entry points and navigation guards.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="border-b border-white/[0.06]">
        <div className="max-w-6xl mx-auto px-6 py-24 space-y-12">
          <div className="max-w-xl space-y-2">
            <h2 className="text-2xl sm:text-3xl font-semibold text-white">How RepoGuide works</h2>
            <p className="text-slate-400">
              Three simple steps from a GitHub link to structured codebase documentation.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                title: 'Paste a public GitHub URL',
                desc: 'RepoGuide validates the repository link and retrieves live project details and folder structure safely.',
              },
              {
                step: '02',
                title: 'Organize analysis reports',
                desc: 'Review structured sections covering overview, technologies, folder layout, architecture, and onboarding steps.',
              },
              {
                step: '03',
                title: 'Ask questions & save notes',
                desc: 'Keep repository-linked conversations, personal notes, and direct file path references together in one place.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-xl bg-[#11141d] border border-white/[0.07] p-6 space-y-3 hover:border-white/[0.13] transition-colors"
              >
                <span className="text-xs font-mono text-blue-400">{item.step}</span>
                <h3 className="text-base font-semibold text-white">{item.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-6xl mx-auto px-6 py-24 space-y-12">
        <div className="max-w-xl space-y-2">
          <h2 className="text-2xl sm:text-3xl font-semibold text-white">
            Designed for clarity, not clutter
          </h2>
          <p className="text-slate-400">
            Focused tools built for students and developers reading unfamiliar repositories.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {[
            {
              icon: FolderGit2,
              title: 'Repository Library',
              desc: 'Save public GitHub repositories, inspect file trees, and filter quickly by name, owner, language, or date.',
            },
            {
              icon: FileBarChart2,
              title: 'Structured Analysis Reports',
              desc: 'Navigate neatly separated tabs for overview, technologies, folder structure, architecture, API routes, and setup.',
            },
            {
              icon: Layers,
              title: 'Clean Architecture Views',
              desc: 'Understand how frontend views, services, and data storage connect without drowning in raw source dumps.',
            },
            {
              icon: ShieldCheck,
              title: 'Private by Default',
              desc: 'Every saved repository, report, and conversation stays strictly isolated to your account with automatic sensitive-file filtering.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-xl bg-[#11141d] border border-white/[0.07] p-6 flex items-start gap-4 hover:border-white/[0.12] transition-colors"
              >
                <div className="h-9 w-9 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-[15px] font-semibold text-white">{item.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
