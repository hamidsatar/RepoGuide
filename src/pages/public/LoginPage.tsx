import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { GitBranch } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card, CardBody } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { useNotifications } from '../../hooks/useNotifications';
import { loginWithEmail, loginWithGoogle, requestPasswordReset } from '../../services/authService';
import { validateEmail, validatePassword } from '../../lib/validators';
import { getSafeErrorMessage } from '../../lib/firestoreErrors';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { notify } = useNotifications();
  const redirectPath = (location.state as { from?: string } | null)?.from || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const emailCheck = validateEmail(email);
    const passwordCheck = validatePassword(password, false);

    if (!emailCheck.valid || !passwordCheck.valid) {
      setErrors({ email: emailCheck.error, password: passwordCheck.error });
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await loginWithEmail(email, password);
      notify('success', 'Welcome back', 'You are signed in to RepoGuide.');
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setErrors({ form: getSafeErrorMessage(err, 'Unable to sign in. Please check your credentials.') });
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrors({});
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
      notify('success', 'Welcome back', 'Signed in with Google.');
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setErrors({ form: getSafeErrorMessage(err, 'Google sign-in failed. Please try again.') });
    } finally {
      setGoogleLoading(false);
    }
  };

  const handlePasswordReset = async (e: FormEvent) => {
    e.preventDefault();
    const check = validateEmail(resetEmail);
    if (!check.valid) {
      notify('error', 'Invalid email', check.error);
      return;
    }
    setResetLoading(true);
    try {
      await requestPasswordReset(resetEmail);
    } catch {
      // Do not reveal account existence
    } finally {
      notify('info', 'Check your inbox', 'If an account matches that email, a reset link has been sent.');
      setResetOpen(false);
      setResetEmail('');
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-14">
      <div className="w-full max-w-[400px] space-y-6">
        <div className="text-center space-y-2.5">
          <div className="mx-auto h-10 w-10 rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center text-white shadow-[0_6px_20px_rgba(59,130,246,0.28)]">
            <GitBranch className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-semibold text-white">Sign in to RepoGuide</h1>
          <p className="text-sm text-slate-400">Continue to your repositories and analysis reports.</p>
        </div>

        <Card className="rounded-2xl">
          <CardBody className="p-6 space-y-5">
            {errors.form && (
              <div className="rounded-lg bg-rose-500/10 border border-rose-500/25 px-3.5 py-2.5 text-sm text-rose-300">
                {errors.form}
              </div>
            )}

            <Button
              variant="secondary"
              className="w-full"
              loading={googleLoading}
              disabled={submitting}
              onClick={() => void handleGoogleSignIn()}
            >
              Continue with Google
            </Button>

            <div className="flex items-center gap-3 text-xs text-slate-500">
              <div className="flex-1 h-px bg-white/[0.06]" />
              <span>or</span>
              <div className="flex-1 h-px bg-white/[0.06]" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Input
                label="Email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={errors.email}
                placeholder="you@example.com"
              />
              <Input
                label="Password"
                type="password"
                showPasswordToggle
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={errors.password}
                placeholder="Enter your password"
              />

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email);
                    setResetOpen(true);
                  }}
                  className="text-xs text-blue-400 hover:text-blue-300 cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>

              <Button type="submit" className="w-full" loading={submitting} disabled={googleLoading}>
                Sign in
              </Button>
            </form>
          </CardBody>
        </Card>

        <p className="text-center text-sm text-slate-400">
          New to RepoGuide?{' '}
          <Link to="/register" className="text-blue-400 hover:text-blue-300 font-medium">
            Create an account
          </Link>
        </p>
      </div>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset password"
        description="Enter your email address to receive a password reset link."
      >
        <form onSubmit={handlePasswordReset} className="space-y-4">
          <Input
            label="Email address"
            type="email"
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            placeholder="you@example.com"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={resetLoading}>
              Send link
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
