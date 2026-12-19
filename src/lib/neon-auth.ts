export interface NeonConfig {
  authUrl: string;
  apiUrl: string;
  isAuthConfigured: boolean;
  isApiConfigured: boolean;
}

export interface NeonUser {
  id: string;
  email: string;
  name?: string | null;
  image?: string | null;
  emailVerified?: boolean;
  createdAt?: string;
}

export interface NeonSession {
  id?: string;
  token?: string;
  userId?: string;
  expiresAt?: string;
}

export interface SessionData {
  user: NeonUser;
  session: NeonSession;
}

export interface AuthResult<T> {
  ok: boolean;
  data: T | null;
  error?: string;
  code?: 'NOT_CONFIGURED' | 'NETWORK_ERROR' | 'HTTP_ERROR';
  serverCode?: string;
  status?: number;
}

export interface LauncherCallbackParams {
  valid: boolean;
  port?: number;
  state?: string;
  reason?: 'missing_port' | 'invalid_port' | 'missing_state' | 'invalid_state';
}

function normalizeUrl(raw: unknown): string {
  if (typeof raw !== 'string') {
    return '';
  }
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) {
    return '';
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    return trimmed;
  } catch {
    return '';
  }
}

export function getNeonConfig(): NeonConfig {
  const authUrl = normalizeUrl(import.meta.env.PUBLIC_NEON_AUTH_URL);
  const apiUrl = normalizeUrl(import.meta.env.PUBLIC_NEON_API_URL);
  return {
    authUrl,
    apiUrl,
    isAuthConfigured: authUrl.length > 0,
    isApiConfigured: apiUrl.length > 0,
  };
}

function extractSessionData(payload: unknown): SessionData | null {
  if (!payload || typeof payload !== 'object') {
    return null;
  }
  const obj = payload as Record<string, unknown>;
  const rawUser = obj.user as Record<string, unknown> | undefined;
  if (!rawUser || typeof rawUser !== 'object' || typeof rawUser.id !== 'string') {
    return null;
  }
  const rawSession = (obj.session && typeof obj.session === 'object'
    ? obj.session
    : {}) as Record<string, unknown>;
  const fallbackToken = typeof obj.token === 'string' ? obj.token : undefined;

  return {
    user: {
      id: rawUser.id,
      email: typeof rawUser.email === 'string' ? rawUser.email : '',
      name: typeof rawUser.name === 'string' ? rawUser.name : null,
      image: typeof rawUser.image === 'string' ? rawUser.image : null,
      emailVerified: Boolean(rawUser.emailVerified),
      createdAt: typeof rawUser.createdAt === 'string' ? rawUser.createdAt : undefined,
    },
    session: {
      id: typeof rawSession.id === 'string' ? rawSession.id : undefined,
      token:
        typeof rawSession.token === 'string'
          ? rawSession.token
          : fallbackToken,
      userId: typeof rawSession.userId === 'string' ? rawSession.userId : rawUser.id,
      expiresAt: typeof rawSession.expiresAt === 'string' ? rawSession.expiresAt : undefined,
    },
  };
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    if (typeof obj.message === 'string' && obj.message.trim()) {
      return obj.message.trim();
    }
    if (typeof obj.error === 'string' && obj.error.trim()) {
      return obj.error.trim();
    }
  }
  return fallback;
}

export async function authFetch<T>(
  endpointPath: string,
  init: RequestInit = {}
): Promise<AuthResult<T>> {
  const { authUrl, isAuthConfigured } = getNeonConfig();
  if (!isAuthConfigured) {
    return {
      ok: false,
      data: null,
      code: 'NOT_CONFIGURED',
      error: 'Neon Auth URL is not configured.',
    };
  }

  const cleanPath = endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`;
  const url = `${authUrl}${cleanPath}`;

  try {
    const response = await fetch(url, {
      ...init,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init.headers ?? {}),
      },
    });

    let payload: unknown = null;
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      payload = await response.json().catch(() => null);
    } else {
      const text = await response.text().catch(() => '');
      payload = text ? { message: text } : null;
    }

    if (!response.ok) {
      const serverCode =
        payload &&
        typeof payload === 'object' &&
        typeof (payload as Record<string, unknown>).code === 'string'
          ? String((payload as Record<string, unknown>).code)
          : undefined;
      return {
        ok: false,
        data: null,
        code: 'HTTP_ERROR',
        serverCode,
        status: response.status,
        error: extractErrorMessage(payload, `HTTP ${response.status}`),
      };
    }

    return {
      ok: true,
      data: payload as T,
      status: response.status,
    };
  } catch {
    return {
      ok: false,
      data: null,
      code: 'NETWORK_ERROR',
      error: 'Unable to reach Neon Auth server.',
    };
  }
}

export async function getSession(): Promise<AuthResult<SessionData | null>> {
  const res = await authFetch<unknown>('/get-session', { method: 'GET' });
  if (!res.ok) {
    return {
      ok: false,
      data: null,
      code: res.code,
      status: res.status,
      error: res.error,
    };
  }
  return {
    ok: true,
    data: extractSessionData(res.data),
    status: res.status,
  };
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<AuthResult<SessionData>> {
  const res = await authFetch<unknown>('/sign-in/email', {
    method: 'POST',
    body: JSON.stringify({ email: email.trim(), password }),
  });
  if (!res.ok) {
    return {
      ok: false,
      data: null,
      code: res.code,
      serverCode: res.serverCode,
      status: res.status,
      error: res.error,
    };
  }
  const session = extractSessionData(res.data);
  if (session) {
    return { ok: true, data: session, status: res.status };
  }
  const refreshed = await getSession();
  return {
    ok: refreshed.ok && Boolean(refreshed.data),
    data: refreshed.data,
    code: refreshed.code,
    serverCode: refreshed.serverCode,
    status: refreshed.status,
    error: refreshed.error,
  };
}

export async function signUpWithEmail(
  email: string,
  password: string,
  name: string
): Promise<AuthResult<SessionData | null>> {
  const res = await authFetch<unknown>('/sign-up/email', {
    method: 'POST',
    body: JSON.stringify({
      email: email.trim(),
      password,
      name: name.trim(),
    }),
  });
  if (!res.ok) {
    return {
      ok: false,
      data: null,
      code: res.code,
      serverCode: res.serverCode,
      status: res.status,
      error: res.error,
    };
  }
  const session = extractSessionData(res.data);
  if (session) {
    return { ok: true, data: session, status: res.status };
  }
  const refreshed = await getSession();
  return {
    ok: true,
    data: refreshed.ok ? refreshed.data : null,
    status: res.status,
  };
}

export async function signOut(): Promise<AuthResult<null>> {
  const res = await authFetch<unknown>('/sign-out', {
    method: 'POST',
    body: JSON.stringify({}),
  });
  return {
    ok: res.ok,
    data: null,
    code: res.code,
    status: res.status,
    error: res.error,
  };
}

export function parseLauncherCallbackParams(search: string): LauncherCallbackParams {
  const params = new URLSearchParams(search);
  const rawPort = params.get('port');
  const rawState = params.get('state');

  if (!rawPort || !rawPort.trim()) {
    return { valid: false, reason: 'missing_port' };
  }
  if (!/^\d{4,5}$/.test(rawPort.trim())) {
    return { valid: false, reason: 'invalid_port' };
  }
  const port = Number.parseInt(rawPort.trim(), 10);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    return { valid: false, reason: 'invalid_port' };
  }

  if (!rawState || !rawState.trim()) {
    return { valid: false, reason: 'missing_state' };
  }
  const state = rawState.trim();
  if (state.length > 512 || /[\r\n\s]/.test(state)) {
    return { valid: false, reason: 'invalid_state' };
  }

  return { valid: true, port, state };
}

export function isSignedJwt(token: string): boolean {
  const trimmed = token.trim();
  if (!trimmed || /\s/.test(trimmed)) {
    return false;
  }
  const parts = trimmed.split('.');
  return parts.length === 3 && parts.every((part) => part.length > 0);
}

export function buildLauncherRedirectUrl(
  port: number,
  state: string,
  code: string
): string | null {
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    return null;
  }
  if (!isSignedJwt(code)) {
    return null;
  }
  const url = new URL(`http://127.0.0.1:${port}/callback`);
  if (
    url.protocol !== 'http:' ||
    url.hostname !== '127.0.0.1' ||
    url.port !== String(port) ||
    url.pathname !== '/callback'
  ) {
    return null;
  }
  url.searchParams.set('code', code.trim());
  url.searchParams.set('state', state);
  return url.toString();
}

export function sanitizeReturnPath(raw: string | null): string | null {
  if (!raw) {
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return null;
  }
  try {
    const resolved = new URL(trimmed, window.location.origin);
    if (resolved.origin !== window.location.origin) {
      return null;
    }
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return null;
  }
}

export {
  changePassword,
  listSessions,
  requestPasswordReset,
  resetPassword,
  revokeOtherSessions,
  revokeSession,
  sendVerificationOtp,
  verifyEmailOtp,
  type NeonSessionItem,
} from './neon-auth-security';
