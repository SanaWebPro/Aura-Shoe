import React, { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { useStore } from '../context/StoreContext';

interface AuthStatus {
  envConfigured: boolean;
  setupRequired: boolean;
  usernameHint: string;
}

export const AdminLoginPage: React.FC = () => {
  const { adminToken, setAdminSession, navigate, settings } = useStore();
  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (adminToken) {
      navigate('/admin');
      return;
    }
    fetch('/api/admin/status')
      .then((res) => res.json())
      .then((data: AuthStatus) => {
        setStatus(data);
        if (data.usernameHint) setUsername(data.usernameHint);
      })
      .catch(() => {
        setError('Unable to reach authentication server.');
      });
  }, [adminToken, navigate]);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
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
        body: JSON.stringify({ username, password }),
      });
      const data = (await res.json()) as { token?: string; username?: string; error?: string };
      if (!res.ok || !data.token) {
        setError(data.error || 'Could not initialize admin account.');
        return;
      }
      setAdminSession(data.token, data.username || username);
      navigate('/admin');
    } catch {
      setError('Network error during setup.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = (await res.json()) as {
        token?: string;
        username?: string;
        error?: string;
        setupRequired?: boolean;
      };
      if (!res.ok || !data.token) {
        if (data.setupRequired) {
          setStatus((s) => (s ? { ...s, setupRequired: true } : s));
        }
        setError(data.error || 'Invalid credentials.');
        return;
      }
      setAdminSession(data.token, data.username || username);
      navigate('/admin');
    } catch {
      setError('Network error while signing in.');
    } finally {
      setSubmitting(false);
    }
  };

  const isSetup = Boolean(status?.setupRequired);

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-20">
      <div className="bg-[#1C153E] p-8 rounded-sm">
        <div className="flex items-center gap-2.5 text-[#F8F7FF]">
          <Lock className="w-5 h-5" />
          <h1 className="font-display text-2xl font-bold">
            {isSetup ? 'Set Up Admin Console' : 'Admin Sign In'}
          </h1>
        </div>
        <p className="mt-2 text-sm text-[#C8BFEF]">
          {isSetup
            ? `No admin password is set yet. Create a password to open the ${settings.storeName} Admin Dashboard.`
            : `Sign in to manage ${settings.storeName} shoes, orders, banners and store settings.`}
        </p>

        {error && (
          <div className="mt-4 p-3 bg-[#3B1224] border border-[#7F1D3A] text-[#FDA4AF] text-xs font-medium rounded-sm">
            {error}
          </div>
        )}

        <form onSubmit={isSetup ? handleSetup : handleLogin} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-user" className="block text-xs font-semibold text-[#F8F7FF] mb-1">
              Username
            </label>
            <input
              id="admin-user"
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full h-11 px-3.5 text-sm bg-[#161133] border border-[#453880] focus:border-[#A855F7] rounded-sm outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-pass" className="block text-xs font-semibold text-[#F8F7FF] mb-1">
              {isSetup ? 'Create Password (min 8 chars)' : 'Password'}
            </label>
            <input
              id="admin-pass"
              type="password"
              required
              autoComplete={isSetup ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-11 px-3.5 text-sm bg-[#161133] border border-[#453880] focus:border-[#A855F7] rounded-sm outline-none"
            />
          </div>

          {isSetup && (
            <div>
              <label htmlFor="admin-pass-confirm" className="block text-xs font-semibold text-[#F8F7FF] mb-1">
                Confirm Password
              </label>
              <input
                id="admin-pass-confirm"
                type="password"
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full h-11 px-3.5 text-sm bg-[#161133] border border-[#453880] focus:border-[#A855F7] rounded-sm outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || status === null}
            className="w-full h-11 bg-blue-purple hover:bg-[#7C3AED] disabled:opacity-50 text-white text-sm font-semibold rounded-sm transition-colors cursor-pointer"
          >
            {submitting
              ? 'Verifying...'
              : isSetup
              ? 'Initialize & Open Dashboard'
              : 'Sign In'}
          </button>
        </form>

        <p className="mt-5 text-[11px] text-[#9E92CA] leading-relaxed">
          Sessions are kept in memory and verified server-side. For production deployment, configure <code className="font-mono">ADMIN_PASSWORD</code> in your hosting environment variables.
        </p>
      </div>
    </div>
  );
};
