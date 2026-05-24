/** Shape stored in sessionStorage under `session` (Supabase-style auth payload). */
export type StoredAuthSession = Record<string, unknown> & {
  access_token?: string;
  user?: { email?: string; role?: string };
};

export function readStoredSession(): StoredAuthSession | null {
  try {
    const raw = sessionStorage.getItem('session');
    if (!raw?.trim()) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (parsed === null || typeof parsed !== 'object') return null;
    return parsed as StoredAuthSession;
  } catch {
    try {
      sessionStorage.removeItem('session');
    } catch {
      /* ignore */
    }
    return null;
  }
}

export function getStoredAccessToken(): string {
  const t = readStoredSession()?.access_token;
  return typeof t === 'string' ? t : '';
}

export function getStoredAccessTokenOrNull(): string | null {
  const t = getStoredAccessToken();
  return t.length > 0 ? t : null;
}

export function getStoredUserEmail(): string {
  const u = readStoredSession()?.user;
  const e =
    u && typeof u === 'object' && 'email' in u
      ? (u as { email?: unknown }).email
      : undefined;
  return typeof e === 'string' ? e : '';
}
