import { FormEvent, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';

export function CustomerLoginPage() {
  const { loginCustomer } = useStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next') || '/account';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await loginCustomer(email, password);
      navigate(next.startsWith('/') ? next : '/account');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:py-24">
      <div className="border border-border-subtle bg-surface-elevated p-7 sm:p-9">
        <h1 className="font-display text-2xl font-semibold text-ink">Customer Sign In</h1>
        <p className="mt-1.5 text-sm text-ink-secondary">
          Access your saved addresses, wishlist, and order history.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-ink-secondary">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-sm border border-border-subtle bg-canvas px-3.5 text-sm focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="login-pass" className="block text-xs font-medium text-ink-secondary">
              Password
            </label>
            <input
              id="login-pass"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-sm border border-border-subtle bg-canvas px-3.5 text-sm focus:border-accent focus:outline-none"
            />
          </div>

          {error && <p className="text-xs font-medium text-red-700">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="h-11 w-full rounded-sm bg-accent text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
          >
            {busy ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-ink-secondary">
          New customer?{' '}
          <Link to="/register" className="font-semibold text-accent underline underline-offset-4">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export function CustomerRegisterPage() {
  const { registerCustomer } = useStore();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await registerCustomer({ fullName, email, phone, password });
      navigate('/account');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:py-24">
      <div className="border border-border-subtle bg-surface-elevated p-7 sm:p-9">
        <h1 className="font-display text-2xl font-semibold text-ink">Create Account</h1>
        <p className="mt-1.5 text-sm text-ink-secondary">
          Your guest shopping cart and wishlist will merge safely after registration.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-medium text-ink-secondary">
              Full Name
            </label>
            <input
              id="reg-name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-sm border border-border-subtle bg-canvas px-3.5 text-sm focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="reg-phone" className="block text-xs font-medium text-ink-secondary">
              Phone Number
            </label>
            <input
              id="reg-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="03XX-XXXXXXX"
              className="mt-1.5 h-11 w-full rounded-sm border border-border-subtle bg-canvas px-3.5 text-sm focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium text-ink-secondary">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-sm border border-border-subtle bg-canvas px-3.5 text-sm focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="reg-pass" className="block text-xs font-medium text-ink-secondary">
              Password (minimum 8 characters)
            </label>
            <input
              id="reg-pass"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-sm border border-border-subtle bg-canvas px-3.5 text-sm focus:border-accent focus:outline-none"
            />
          </div>

          {error && <p className="text-xs font-medium text-red-700">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="h-11 w-full rounded-sm bg-accent text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
          >
            {busy ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-ink-secondary">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-accent underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
