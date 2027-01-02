import { Link, Outlet } from 'react-router-dom';
import { GitBranch } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/ui/Button';

export function PublicLayout() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-[#0a0b0f] text-[#f1f5f9]">
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#0a0b0f]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-[15px] font-semibold tracking-tight text-white whitespace-nowrap shrink-0"
            style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
          >
            <span className="h-7 w-7 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shrink-0">
              <GitBranch className="h-3.5 w-3.5 text-white" aria-hidden="true" />
            </span>
            RepoGuide
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm text-slate-400">
            <a href="#how-it-works" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              How it works
            </a>
            <a href="#features" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            {!user && (
              <Link to="/login" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
                Sign in
              </Link>
            )}
          </nav>

          <div className="flex items-center shrink-0">
            <Link to={user ? '/dashboard' : '/register'}>
              <Button size="sm">{user ? 'Open Dashboard' : 'Get Started'}</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-white/[0.06] bg-[#08090c]">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            <span className="font-medium text-slate-300">RepoGuide</span>
            <span className="mx-2">·</span>
            <span>AI Codebase Understanding Assistant</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#how-it-works" className="hover:text-slate-300 transition-colors">
              How it works
            </a>
            <Link to="/login" className="hover:text-slate-300 transition-colors">
              Sign in
            </Link>
            <Link to="/register" className="hover:text-slate-300 transition-colors">
              Create account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
