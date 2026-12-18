import { getNeonConfig } from './neon-auth';

export type AgeMode = 'standard' | 'adult_18_plus';

export interface SpectraProfile {
  user_id: string;
  username: string;
  display_name: string;
  age_mode: AgeMode;
  role: string;
  created_at: string;
  updated_at: string;
}

export interface UpsertProfilePayload {
  user_id: string;
  username: string;
  display_name: string;
  age_mode: AgeMode;
  updated_at?: string;
}

export interface SpectraCloudSettings {
  user_id: string;
  game_id: string;
  settings_json: Record<string, unknown>;
  schema_version: number;
  updated_at: string;
}

export interface UpsertCloudSettingsPayload {
  user_id: string;
  game_id: string;
  settings_json: Record<string, unknown>;
  schema_version?: number;
  updated_at?: string;
}

export interface DataApiResult<T> {
  ok: boolean;
  data: T | null;
  error?: string;
  code?: 'NOT_CONFIGURED' | 'AUTH_REQUIRED' | 'NETWORK_ERROR' | 'HTTP_ERROR';
  pgCode?: string;
  status?: number;
}

interface CachedJwt {
  token: string;
  expiresAtMs: number;
}

let cachedJwt: CachedJwt | null = null;

function normalizeApiUrl(raw: unknown): string {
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

export function getNeonApiUrl(): string {
  return normalizeApiUrl(import.meta.env.PUBLIC_NEON_API_URL);
}

export function clearDataApiTokenCache(): void {
  cachedJwt = null;
}

function parseJwtExpiryMs(jwt: string): number {
  const parts = jwt.split('.');
  if (parts.length < 2) {
    return Date.now() + 60_000;
  }
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const decoded = JSON.parse(atob(padded)) as Record<string, unknown>;
    if (typeof decoded.exp === 'number' && Number.isFinite(decoded.exp)) {
      return decoded.exp * 1000;
    }
  } catch {
    // Fallback to short cache TTL if payload cannot be decoded
  }
  return Date.now() + 60_000;
}

export async function getDataApiJwt(forceRefresh = false): Promise<DataApiResult<string>> {
  const { authUrl, isAuthConfigured } = getNeonConfig();
  if (!isAuthConfigured) {
    return {
      ok: false,
      data: null,
      code: 'NOT_CONFIGURED',
      error: 'Neon Auth URL is not configured.',
    };
  }

  if (!forceRefresh && cachedJwt && cachedJwt.expiresAtMs - Date.now() > 30_000) {
    return { ok: true, data: cachedJwt.token };
  }

  try {
    const response = await fetch(`${authUrl}/token`, {
      method: 'GET',
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });

    const headerJwt = response.headers.get('set-auth-jwt')?.trim() || '';
    let bodyToken = '';
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;
      if (payload && typeof payload.token === 'string') {
        bodyToken = payload.token.trim();
      }
    }

    const token = bodyToken || headerJwt;
    if (!response.ok || !token) {
      cachedJwt = null;
      return {
        ok: false,
        data: null,
        code: response.status === 401 || response.status === 403 ? 'AUTH_REQUIRED' : 'HTTP_ERROR',
        status: response.status,
        error: `Failed to obtain Data API token (HTTP ${response.status}).`,
      };
    }

    cachedJwt = {
      token,
      expiresAtMs: parseJwtExpiryMs(token),
    };

    return { ok: true, data: token, status: response.status };
  } catch {
    return {
      ok: false,
      data: null,
      code: 'NETWORK_ERROR',
      error: 'Unable to reach Neon Auth server for token exchange.',
    };
  }
}

function extractPgError(payload: unknown, fallback: string): { message: string; pgCode?: string } {
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    const pgCode = typeof obj.code === 'string' ? obj.code : undefined;
    if (typeof obj.message === 'string' && obj.message.trim()) {
      return { message: obj.message.trim(), pgCode };
    }
    if (typeof obj.error === 'string' && obj.error.trim()) {
      return { message: obj.error.trim(), pgCode };
    }
  }
  return { message: fallback };
}

async function dataApiFetch<T>(
  path: string,
  init: RequestInit = {},
  allowAuthRetry = true
): Promise<DataApiResult<T>> {
  const apiUrl = getNeonApiUrl();
  if (!apiUrl) {
    return {
      ok: false,
      data: null,
      code: 'NOT_CONFIGURED',
      error: 'Neon Data API URL is not configured.',
    };
  }

  const jwtRes = await getDataApiJwt(!allowAuthRetry);
  if (!jwtRes.ok || !jwtRes.data) {
    return {
      ok: false,
      data: null,
      code: jwtRes.code || 'AUTH_REQUIRED',
      status: jwtRes.status,
      error: jwtRes.error || 'Authentication token required.',
    };
  }

  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${apiUrl}${cleanPath}`;

  try {
    const response = await fetch(url, {
      ...init,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${jwtRes.data}`,
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init.headers ?? {}),
      },
    });

    if (response.status === 401 && allowAuthRetry) {
      clearDataApiTokenCache();
      return dataApiFetch<T>(path, init, false);
    }

    if (response.status === 204) {
      return { ok: true, data: null, status: response.status };
    }

    let payload: unknown = null;
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      payload = await response.json().catch(() => null);
    } else {
      const text = await response.text().catch(() => '');
      payload = text ? { message: text } : null;
    }

    if (!response.ok) {
      const { message, pgCode } = extractPgError(payload, `HTTP ${response.status}`);
      return {
        ok: false,
        data: null,
        code: 'HTTP_ERROR',
        pgCode,
        status: response.status,
        error: message,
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
      error: 'Unable to reach Neon Data API.',
    };
  }
}

export async function getProfile(userId: string): Promise<DataApiResult<SpectraProfile | null>> {
  const encodedId = encodeURIComponent(userId);
  const res = await dataApiFetch<SpectraProfile[]>(
    `/spectra_profiles?user_id=eq.${encodedId}&select=*`,
    { method: 'GET' }
  );
  if (!res.ok) {
    return {
      ok: false,
      data: null,
      code: res.code,
      pgCode: res.pgCode,
      status: res.status,
      error: res.error,
    };
  }
  const rows = Array.isArray(res.data) ? res.data : [];
  return {
    ok: true,
    data: rows[0] ?? null,
    status: res.status,
  };
}

export async function upsertProfile(
  payload: UpsertProfilePayload
): Promise<DataApiResult<SpectraProfile>> {
  const body = {
    user_id: payload.user_id,
    username: payload.username.trim(),
    display_name: payload.display_name.trim(),
    age_mode: payload.age_mode,
    updated_at: payload.updated_at ?? new Date().toISOString(),
  };

  const res = await dataApiFetch<SpectraProfile[]>('/spectra_profiles?on_conflict=user_id', {
    method: 'POST',
    headers: {
      Prefer: 'resolution=merge-duplicates,return=representation',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    return {
      ok: false,
      data: null,
      code: res.code,
      pgCode: res.pgCode,
      status: res.status,
      error: res.error,
    };
  }

  const rows = Array.isArray(res.data) ? res.data : [];
  return {
    ok: Boolean(rows[0]),
    data: rows[0] ?? null,
    status: res.status,
    error: rows[0] ? undefined : 'Profile record was not returned by Data API.',
  };
}

export async function listCloudSettings(
  userId: string
): Promise<DataApiResult<SpectraCloudSettings[]>> {
  const encodedId = encodeURIComponent(userId);
  const res = await dataApiFetch<SpectraCloudSettings[]>(
    `/spectra_cloud_settings?user_id=eq.${encodedId}&select=*`,
    { method: 'GET' }
  );
  if (!res.ok) {
    return {
      ok: false,
      data: null,
      code: res.code,
      pgCode: res.pgCode,
      status: res.status,
      error: res.error,
    };
  }
  return {
    ok: true,
    data: Array.isArray(res.data) ? res.data : [],
    status: res.status,
  };
}

export async function upsertCloudSettings(
  payload: UpsertCloudSettingsPayload
): Promise<DataApiResult<SpectraCloudSettings>> {
  const body = {
    user_id: payload.user_id,
    game_id: payload.game_id.trim(),
    settings_json: payload.settings_json,
    schema_version: payload.schema_version ?? 1,
    updated_at: payload.updated_at ?? new Date().toISOString(),
  };

  const res = await dataApiFetch<SpectraCloudSettings[]>(
    '/spectra_cloud_settings?on_conflict=user_id,game_id',
    {
      method: 'POST',
      headers: {
        Prefer: 'resolution=merge-duplicates,return=representation',
      },
      body: JSON.stringify(body),
    }
  );

  if (!res.ok) {
    return {
      ok: false,
      data: null,
      code: res.code,
      pgCode: res.pgCode,
      status: res.status,
      error: res.error,
    };
  }

  const rows = Array.isArray(res.data) ? res.data : [];
  return {
    ok: Boolean(rows[0]),
    data: rows[0] ?? null,
    status: res.status,
    error: rows[0] ? undefined : 'Cloud settings record was not returned by Data API.',
  };
}

export async function deleteCloudSettings(
  userId: string,
  gameId: string
): Promise<DataApiResult<null>> {
  const encodedId = encodeURIComponent(userId);
  const encodedGame = encodeURIComponent(gameId);
  const res = await dataApiFetch<null>(
    `/spectra_cloud_settings?user_id=eq.${encodedId}&game_id=eq.${encodedGame}`,
    { method: 'DELETE' }
  );
  return {
    ok: res.ok,
    data: null,
    code: res.code,
    pgCode: res.pgCode,
    status: res.status,
    error: res.error,
  };
}
