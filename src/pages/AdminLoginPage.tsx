import React, { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';

interface AuthStatus {
  envConfigured: boolean;
  setupRequired: boolean;
  emailHint?: string;
  usernameHint?: string;
}

async function parseJsonSafe<T>(res: Response): Promise<{ ok: boolean; data: T | null; rawText: string }> {
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      const data = (await res.json()) as T;
      return { ok: true, data, rawText: '' };
    } catch {
      return { ok: false, data: null, rawText: '' };
    }
  }
  const rawText = await res.text().catch(() => '');
  return { ok: false, data: null, rawText };
}

export const AdminLoginPage: React.FC = () => {
  const { adminToken, setAdminSession, navigate, settings } = useStore();
  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [statusError, setStatusError] = useState('');
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadStatus = useCallback(async () => {
    setLoadingStatus(true);
    setStatusError('');
    try {
      const res = await fetch('/api/admin/status', { cache: 'no-store' });
      const parsed = await parseJsonSafe<AuthStatus & { error?: string }>(res);
      if (!res.ok || !parsed.ok || !parsed.data || typeof parsed.data.setupRequired !== 'boolean') {
        const msg =
          parsed.data?.error ||
          `Admin API unavailable (HTTP ${res.status}). Check your server/Vercel API deployment and environment variables.`;
        setStatusError(msg);
        return;
      }
      setStatus(parsed.data);
      const hint = parsed.data.emailHint || parsed.data.usernameHint || '';
      if (hint && hint.includes('@')) {
        setEmail((prev) => prev || hint);
      }
    } catch {
      setStatusError('Unable to reach the admin authentication server. Please try again.');
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    if (adminToken) {
      navigate('/admin');
      return;
    }
    loadStatus();
  }, [adminToken, navigate, loadStatus]);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalizedEmail, password }),
      });
      const parsed = await parseJsonSafe<{
        token?: string;
        email?: string;
        username?: string;
        error?: string;
        setupRequired?: boolean;
      }>(res);
      if (!parsed.ok || !parsed.data) {
        setError(
          `Admin API returned an unexpected response (HTTP ${res.status}). Ensure /api/index.mjs is deployed on Vercel.`
        );
        return;
      }
      if (!res.ok || !parsed.data.token) {
        if (res.status === 409 || parsed.data.setupRequired === false) {
          setStatus((s) =>
            s
              ? { ...s, setupRequired: false }
              : { envConfigured: false, setupRequired: false, emailHint: normalizedEmail }
          );
        }
        setError(parsed.data.error || 'Could not initialize admin account.');
        return;
      }
      setAdminSession(parsed.data.token, parsed.data.email || parsed.data.username || normalizedEmail);
      navigate('/admin');
    } catch {
      setError('Network error during setup. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      setError('Please enter both your admin email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: normalizedEmail, password }),
      });
      const parsed = await parseJsonSafe<{
        token?: string;
        email?: string;
        username?: string;
        error?: string;
        setupRequired?: boolean;
      }>(res);
      if (!parsed.ok || !parsed.data) {
        setError(
          `Admin API returned an unexpected response (HTTP ${res.status}). Ensure /api/index.mjs is deployed on Vercel and ADMIN_EMAIL / ADMIN_PASSWORD are set.`
        );
        return;
      }
      if (!res.ok || !parsed.data.token) {
        if (parsed.data.setupRequired) {
          setStatus({ envConfigured: false, setupRequired: true, emailHint: normalizedEmail });
        }
        setError(parsed.data.error || 'Invalid email or password.');
        return;
      }
      setAdminSession(parsed.data.token, parsed.data.email || parsed.data.username || normalizedEmail);
      navigate('/admin');
    } catch {
      setError('Network error while signing in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const isSetup = Boolean(status?.setupRequired);

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-20">
      <div className="bg-[#161133] border border-[#352A68] p-7 sm:p-8 rounded-sm shadow-2xl">
        <div className="h-1 -mx-7 -mt-7 sm:-mx-8 sm:-mt-8 mb-6 bg-rainbow-animated" aria-hidden="true" />
        <div className="flex items-center gap-2.5 text-[#F8F7FF]">
          <div className="w-10 h-10 rounded-sm bg-[#271E54] border border-[#453880] flex items-center justify-center text-[#C084FC] shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold leading-tight">
              {isSetup ? 'Set Up Admin Panel' : 'Admin Panel Sign In'}
            </h1>
            <p className="text-xs text-[#C084FC] font-medium">{settings.storeName}</p>
          </div>
        </div>
        <p className="mt-3 text-sm text-[#C8BFEF] leading-relaxed">
          {isSetup
            ? 'No admin email and password are set yet. Create your admin credentials to manage products, stock quantities, orders, banners, and store settings.'
            : 'Enter your admin email and password to manage products, prices, stock quantities, orders, banners, and store settings.'}
        </p>

        {statusError && (
          <div
            role="alert"
            className="mt-4 p-3 bg-[#3B1224] border border-[#7F1D3A] text-[#FDA4AF] text-xs font-medium rounded-sm flex items-start justify-between gap-2"
          >
            <span>{statusError}</span>
            <button
              type="button"
              onClick={loadStatus}
              disabled={loadingStatus}
              className="shrink-0 inline-flex items-center gap-1 text-[#F8F7FF] underline cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${loadingStatus ? 'animate-spin' : ''}`} />
              Retry
            </button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 p-3 bg-[#3B1224] border border-[#7F1D3A] text-[#FDA4AF] text-xs font-medium rounded-sm"
          >
            {error}
          </div>
        )}

        <form onSubmit={isSetup ? handleSetup : handleLogin} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-xs font-semibold text-[#F8F7FF] mb-1">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#9E92CA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                placeholder="admin@yourstore.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                className="w-full h-11 pl-10 pr-3.5 text-sm bg-[#0E0A22] border border-[#453880] focus:border-[#A855F7] rounded-sm text-[#F8F7FF] placeholder:text-[#9E92CA] outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-pass" className="block text-xs font-semibold text-[#F8F7FF] mb-1">
              {isSetup ? 'Create Password (min 8 chars)' : 'Password'}
            </label>
            <div className="relative">
              <input
                id="admin-pass"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete={isSetup ? 'new-password' : 'current-password'}
                placeholder={isSetup ? 'Minimum 8 characters' : 'Enter your password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                className="w-full h-11 pl-3.5 pr-10 text-sm bg-[#0E0A22] border border-[#453880] focus:border-[#A855F7] rounded-sm text-[#F8F7FF] placeholder:text-[#9E92CA] outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#9E92CA] hover:text-white cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {isSetup && (
            <div>
              <label
                htmlFor="admin-pass-confirm"
                className="block text-xs font-semibold text-[#F8F7FF] mb-1"
              >
                Confirm Password
              </label>
              <input
                id="admin-pass-confirm"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (error) setError('');
                }}
                className="w-full h-11 px-3.5 text-sm bg-[#0E0A22] border border-[#453880] focus:border-[#A855F7] rounded-sm text-[#F8F7FF] placeholder:text-[#9E92CA] outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 bg-blue-purple hover:bg-[#7C3AED] disabled:opacity-50 text-white text-sm font-semibold rounded-sm transition-colors cursor-pointer"
          >
            {submitting
              ? 'Verifying...'
              : isSetup
              ? 'Create Admin & Open Panel'
              : 'Sign In to Admin Panel'}
          </button>
        </form>

        <p className="mt-5 text-[11px] text-[#9E92CA] leading-relaxed">
          Admin sessions stay in memory and are verified server-side. For permanent production login, set <code className="font-mono">ADMIN_EMAIL</code> and <code className="font-mono">ADMIN_PASSWORD</code> in your hosting Secrets.
        </p>
      </div>
    </div>
  );
};
