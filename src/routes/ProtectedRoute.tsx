import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AlertCircle, ShieldBan } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { PageLoader } from '../components/ui/LoadingState';
import { Button } from '../components/ui/Button';

export function ProtectedRoute() {
  const { user, isSuspended, loading, profileError, retryProfileLoad, signOut } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0b0f] flex items-center justify-center">
        <PageLoader label="Verifying your session..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (profileError) {
    return (
      <div className="min-h-screen bg-[#0a0b0f] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-[#12151f] border border-white/[0.08] p-8 text-center space-y-4">
          <div className="mx-auto h-11 w-11 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
            <AlertCircle className="h-5 w-5" />
          </div>
          <h1 className="text-lg font-semibold text-white">Unable to load your profile</h1>
          <p className="text-sm text-slate-400 leading-relaxed">{profileError}</p>
          <div className="pt-2 flex items-center justify-center gap-2.5">
            <Button size="sm" onClick={() => void retryProfileLoad()}>
              Retry
            </Button>
            <Button variant="secondary" size="sm" onClick={() => void signOut()}>
              Sign out
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (isSuspended) {
    return (
      <div className="min-h-screen bg-[#0a0b0f] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-[#12151f] border border-white/[0.08] p-8 text-center space-y-4">
          <div className="mx-auto h-11 w-11 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center">
            <ShieldBan className="h-5 w-5" />
          </div>
          <h1 className="text-lg font-semibold text-white">Account suspended</h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            Your account has been suspended by an administrator. Contact support if you believe this is a mistake.
          </p>
          <div className="pt-2">
            <Button variant="secondary" size="sm" onClick={() => void signOut()}>
              Sign out
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return <Outlet />;
}
