/**
 * Safe internal redirect helpers to prevent open redirects and auth loops.
 */
export function sanitizeRedirectPath(raw: string | null | undefined, fallback = '/'): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/')) return fallback;
  // Block protocol-relative URLs (//evil.com) and backslashes (/\evil.com)
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\') || trimmed.includes('://')) {
    return fallback;
  }
  // Prevent auth redirect loops
  const pathname = trimmed.split('?')[0].replace(/\/+$/, '') || '/';
  if (pathname === '/sign-in' || pathname === '/sign-up') {
    return fallback;
  }
  return trimmed;
}

export function getRedirectFromSearch(search: string, fallback = '/'): string {
  try {
    const params = new URLSearchParams(search || '');
    return sanitizeRedirectPath(params.get('redirect'), fallback);
  } catch {
    return fallback;
  }
}

export function buildAuthPath(base: '/sign-in' | '/sign-up', redirectTo?: string): string {
  const safe = sanitizeRedirectPath(redirectTo, '');
  if (!safe || safe === '/') return base;
  return `${base}?redirect=${encodeURIComponent(safe)}`;
}
