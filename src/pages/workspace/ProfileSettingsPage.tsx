import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { MailCheck, RefreshCw } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';
import { auth } from '../../lib/firebase';
import { updateOwnProfile } from '../../services/userService';
import { requestPasswordReset, resendVerificationEmail } from '../../services/authService';
import { validateFullName, validateOptionalText } from '../../lib/validators';
import { getSafeErrorMessage } from '../../lib/firestoreErrors';
import { LIMITS } from '../../lib/constants';
import { formatDate } from '../../utils/formatters';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';

interface VerificationDiagnostic {
  email: string;
  emailVerified: boolean;
  uid: string;
}

export function ProfileSettingsPage() {
  const { user, profile, refreshProfile } = useAuth();
  const { notify } = useNotifications();

  const [name, setName] = useState('');
  const [githubUsername, setGithubUsername] = useState('');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);
  const [resending, setResending] = useState(false);
  const [resetting, setResetting] = useState(false);

  // Temporary diagnostic state for verifying Firebase emailVerified status
  const [diagnostic, setDiagnostic] = useState<VerificationDiagnostic | null>(null);
  const [checkingVerification, setCheckingVerification] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);

  const refreshVerificationStatus = useCallback(async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      setDiagnostic(null);
      return;
    }

    setCheckingVerification(true);
    setVerificationError(null);
    try {
      await currentUser.reload();
      const reloadedUser = auth.currentUser;
      if (!reloadedUser) return;

      // Refresh cached ID token claims silently (never stored, logged, or displayed)
      await reloadedUser.getIdToken(true);

      setDiagnostic({
        email: reloadedUser.email || '—',
        emailVerified: Boolean(reloadedUser.emailVerified),
        uid: reloadedUser.uid,
      });
    } catch (err) {
      setVerificationError(getSafeErrorMessage(err, 'Unable to refresh verification status. Please try again.'));
    } finally {
      setCheckingVerification(false);
    }
  }, []);

  useEffect(() => {
    if (profile) {
      setName(profile.name || '');
      setGithubUsername(profile.githubUsername || '');
      setBio(profile.bio || '');
    }
  }, [profile]);

  useEffect(() => {
    if (user) {
      void refreshVerificationStatus();
    }
  }, [user, refreshVerificationStatus]);

  const effectiveEmailVerified = diagnostic?.emailVerified ?? Boolean(user?.emailVerified);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const nameCheck = validateFullName(name);
    const bioCheck = validateOptionalText(bio, 'Bio', LIMITS.BIO_MAX);
    const ghCheck = validateOptionalText(githubUsername, 'GitHub username', LIMITS.GITHUB_USERNAME_MAX);

    if (!nameCheck.valid || !bioCheck.valid || !ghCheck.valid) {
      notify('error', 'Please check your input', nameCheck.error || bioCheck.error || ghCheck.error);
      return;
    }

    setSaving(true);
    try {
      await updateOwnProfile(user.uid, {
        name,
        bio,
        githubUsername,
        photoURL: profile?.photoURL || '',
      });
      await refreshProfile();
      notify('success', 'Profile updated');
    } catch (err) {
      notify('error', 'Unable to save profile', getSafeErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyEmail = async () => {
    setResending(true);
    try {
      await resendVerificationEmail();
      notify('success', 'Verification email sent', 'Check your inbox for the verification link.');
    } catch (err) {
      notify('error', 'Unable to send email', getSafeErrorMessage(err));
    } finally {
      setResending(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!user?.email) return;
    setResetting(true);
    try {
      await requestPasswordReset(user.email);
      notify('success', 'Reset link sent', `Check ${user.email} for password reset instructions.`);
    } catch (err) {
      notify('error', 'Unable to send reset link', getSafeErrorMessage(err));
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Profile / Settings</h1>
        <p className="mt-1 text-sm text-slate-400">
          Manage your personal details and account preferences.
        </p>
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-sm font-semibold text-white">Profile Information</h2>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <Input
              label="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Input
              label="Email address"
              value={user?.email || ''}
              disabled
            />
            <Input
              label="GitHub username (optional)"
              value={githubUsername}
              onChange={(e) => setGithubUsername(e.target.value)}
              placeholder="octocat"
            />
            <Textarea
              label="Bio (optional)"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Short description about your work or studies..."
            />
            <div className="flex justify-end">
              <Button type="submit" loading={saving}>
                Save changes
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-sm font-semibold text-white">Account Security</h2>
        </CardHeader>
        <CardBody className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-white/[0.06]">
            <div>
              <p className="text-sm font-medium text-white">Email status</p>
              <p className="text-xs text-slate-400 mt-0.5">
                {effectiveEmailVerified ? 'Your email address is verified.' : 'Verify your email address to protect your account.'}
              </p>
            </div>
            {effectiveEmailVerified ? (
              <span className="text-xs font-medium text-emerald-300">Verified</span>
            ) : (
              <Button variant="secondary" size="sm" loading={resending} onClick={() => void handleVerifyEmail()}>
                <MailCheck className="h-3.5 w-3.5" />
                Send verification
              </Button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-white">Password</p>
              <p className="text-xs text-slate-400 mt-0.5">
                Member since {formatDate(profile?.createdAt)}
              </p>
            </div>
            <Button variant="secondary" size="sm" loading={resetting} onClick={() => void handlePasswordReset()}>
              Reset password
            </Button>
          </div>
        </CardBody>
      </Card>

      {/* Temporary diagnostic display — safe to remove once all accounts are verified */}
      <Card>
        <CardHeader>
          <div>
            <h2 className="text-sm font-semibold text-white">Email Verification Diagnostic (Temporary)</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Reloads your Firebase Auth user record and displays current verification status.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            loading={checkingVerification}
            onClick={() => void refreshVerificationStatus()}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        </CardHeader>
        <CardBody className="space-y-3">
          {verificationError && (
            <div className="rounded-lg bg-rose-500/10 border border-rose-500/25 px-3.5 py-2.5 text-xs text-rose-300">
              {verificationError}
            </div>
          )}

          {checkingVerification && !diagnostic ? (
            <p className="text-xs text-slate-400">Checking verification status...</p>
          ) : (
            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg bg-[#0d1018] border border-white/[0.06] p-3">
                <dt className="text-slate-500">Email</dt>
                <dd className="mt-1 text-slate-100 break-all">{diagnostic?.email || user?.email || '—'}</dd>
              </div>
              <div className="rounded-lg bg-[#0d1018] border border-white/[0.06] p-3">
                <dt className="text-slate-500">emailVerified</dt>
                <dd
                  className={`mt-1 font-mono font-semibold ${
                    effectiveEmailVerified ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {effectiveEmailVerified ? 'true' : 'false'}
                </dd>
              </div>
              <div className="rounded-lg bg-[#0d1018] border border-white/[0.06] p-3">
                <dt className="text-slate-500">UID</dt>
                <dd className="mt-1 font-mono text-slate-200 break-all">{diagnostic?.uid || user?.uid || '—'}</dd>
              </div>
            </dl>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
