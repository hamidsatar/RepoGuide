import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GitBranch } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card, CardBody } from '../../components/ui/Card';
import { useNotifications } from '../../hooks/useNotifications';
import { loginWithGoogle, registerWithEmail } from '../../services/authService';
import { validateEmail, validateFullName, validatePassword } from '../../lib/validators';
import { getSafeErrorMessage } from '../../lib/firestoreErrors';

export function RegisterPage() {
  const navigate = useNavigate();
  const { notify } = useNotifications();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
    form?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const nameCheck = validateFullName(name);
    const emailCheck = validateEmail(email);
    const passCheck = validatePassword(password, true);
    const confirmError = password !== confirmPassword ? 'Passwords do not match.' : undefined;

    if (!nameCheck.valid || !emailCheck.valid || !passCheck.valid || confirmError) {
      setErrors({
        name: nameCheck.error,
        email: emailCheck.error,
        password: passCheck.error,
        confirmPassword: confirmError,
      });
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await registerWithEmail(name, email, password);
      notify('success', 'Account created', 'Your RepoGuide workspace is ready.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrors({ form: getSafeErrorMessage(err, 'Unable to create your account. Please try again.') });
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrors({});
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
      notify('success', 'Account ready', 'Signed in with Google.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrors({ form: getSafeErrorMessage(err, 'Google sign-in failed. Please try again.') });
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-14">
      <div className="w-full max-w-[400px] space-y-6">
        <div className="text-center space-y-2.5">
          <div className="mx-auto h-10 w-10 rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center text-white shadow-[0_6px_20px_rgba(59,130,246,0.28)]">
            <GitBranch className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-semibold text-white">Create your account</h1>
          <p className="text-sm text-slate-400">Start analyzing and organizing public GitHub repositories.</p>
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
                label="Full name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                error={errors.name}
                placeholder="Alex Rivera"
              />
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
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={errors.password}
                hint="At least 8 characters with letters and numbers."
                placeholder="Create a password"
              />
              <Input
                label="Confirm password"
                type="password"
                showPasswordToggle
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                error={errors.confirmPassword}
                placeholder="Re-enter your password"
              />
              <Button type="submit" className="w-full" loading={submitting} disabled={googleLoading}>
                Create account
              </Button>
            </form>
          </CardBody>
        </Card>

        <p className="text-center text-sm text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="text-blue-400 hover:text-blue-300 font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
