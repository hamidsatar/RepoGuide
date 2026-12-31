import { Link, Outlet } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { PageLoader } from '../components/ui/LoadingState';
import { Button } from '../components/ui/Button';

export function AdminRoute() {
  const { isAdmin, loading } = useAuth();

  if (loading) {
    return <PageLoader label="Checking administrator permissions..." />;
  }

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto my-16 rounded-2xl bg-[#12151f] border border-white/[0.08] p-8 text-center space-y-4">
        <div className="mx-auto h-11 w-11 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center">
          <ShieldAlert className="h-5 w-5" />
        </div>
        <h1 className="text-lg font-semibold text-white">Access restricted</h1>
        <p className="text-sm text-slate-400">
          You do not have permission to view this page.
        </p>
        <div className="pt-2">
          <Link to="/dashboard">
            <Button variant="secondary" size="sm">Return to Dashboard</Button>
          </Link>
        </div>
      </div>
    );
  }

  return <Outlet />;
}
