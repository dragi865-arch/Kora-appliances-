import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';

export function AdminLoginPage() {
  const { admin, loginAdmin, setupAdmin } = useStore();
  const navigate = useNavigate();

  const [setupRequired, setSetupRequired] = useState<boolean | null>(null);
  const [fullName, setFullName] = useState('Store Administrator');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (admin) {
      navigate('/admin', { replace: true });
      return;
    }
    let active = true;
    void apiFetch<{ setupRequired: boolean }>('/api/admin/setup-status')
      .then((res) => {
        if (active) setSetupRequired(res.setupRequired);
      })
      .catch(() => {
        if (active) setSetupRequired(false);
      });
    return () => {
      active = false;
    };
  }, [admin, navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (setupRequired) {
        await setupAdmin({ fullName, email, password });
      } else {
        await loginAdmin(email, password);
      }
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface px-4 py-12">
      <div className="w-full max-w-md border border-border-subtle bg-surface-elevated p-8">
        <div className="flex items-center gap-2 text-accent">
          <ShieldCheck className="h-5 w-5" />
          <span className="text-xs font-semibold">Protected Admin Portal</span>
        </div>
        <h1 className="mt-3 font-display text-2xl font-semibold text-ink">
          {setupRequired ? 'Claim Administrator Account' : 'Administrator Sign In'}
        </h1>
        <p className="mt-1.5 text-sm text-ink-secondary">
          {setupRequired
            ? 'No administrator account exists yet. Set your credentials below to lock and claim admin access. Alternatively, configure ADMIN_EMAIL and ADMIN_PASSWORD in server environment secrets.'
            : 'Restricted to authorized store administrators with server-side role verification.'}
        </p>

        {setupRequired === null ? (
          <p className="mt-6 text-sm text-ink-muted">Checking administrator status...</p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {setupRequired && (
              <div>
                <label htmlFor="adm-name" className="block text-xs font-medium text-ink-secondary">
                  Administrator Name
                </label>
                <input
                  id="adm-name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-sm border border-border-subtle bg-canvas px-3.5 text-sm"
                />
              </div>
            )}
            <div>
              <label htmlFor="adm-email" className="block text-xs font-medium text-ink-secondary">
                Admin Email
              </label>
              <input
                id="adm-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@yourdomain.pk"
                className="mt-1.5 h-11 w-full rounded-sm border border-border-subtle bg-canvas px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="adm-pass" className="block text-xs font-medium text-ink-secondary">
                Password {setupRequired ? '(minimum 8 characters)' : ''}
              </label>
              <input
                id="adm-pass"
                type="password"
                required
                minLength={setupRequired ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-sm border border-border-subtle bg-canvas px-3.5 text-sm"
              />
            </div>

            {error && <p className="text-xs font-medium text-red-700">{error}</p>}

            <button
              type="submit"
              disabled={busy}
              className="h-11 w-full rounded-sm bg-accent text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
            >
              {busy
                ? 'Verifying...'
                : setupRequired
                  ? 'Create Admin & Enter Dashboard'
                  : 'Sign In to Admin'}
            </button>
          </form>
        )}

        <div className="mt-6 border-t border-border-subtle pt-4 text-center">
          <Link to="/" className="text-xs text-ink-muted hover:text-ink">
            ← Return to storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
