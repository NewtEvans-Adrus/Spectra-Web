import { authFetch, type AuthResult } from './neon-auth';

export interface NeonSessionItem {
  id: string;
  token: string;
  userId?: string;
  expiresAt?: string;
  createdAt?: string;
  updatedAt?: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export async function verifyEmailOtp(
  email: string,
  otp: string
): Promise<AuthResult<unknown>> {
  return authFetch<unknown>('/email-otp/verify-email', {
    method: 'POST',
    body: JSON.stringify({
      email: email.trim(),
      otp: otp.trim(),
    }),
  });
}

export async function sendVerificationOtp(
  email: string,
  callbackURL?: string
): Promise<AuthResult<unknown>> {
  const cleanEmail = email.trim();
  const otpRes = await authFetch<unknown>('/email-otp/send-verification-otp', {
    method: 'POST',
    body: JSON.stringify({
      email: cleanEmail,
      type: 'email-verification',
    }),
  });

  if (otpRes.ok || otpRes.status !== 404) {
    return otpRes;
  }

  return authFetch<unknown>('/send-verification-email', {
    method: 'POST',
    body: JSON.stringify({
      email: cleanEmail,
      ...(callbackURL ? { callbackURL } : {}),
    }),
  });
}

export async function requestPasswordReset(
  email: string,
  redirectTo: string
): Promise<AuthResult<unknown>> {
  const payload = JSON.stringify({
    email: email.trim(),
    redirectTo,
  });

  const primary = await authFetch<unknown>('/request-password-reset', {
    method: 'POST',
    body: payload,
  });

  if (primary.ok || primary.status !== 404) {
    return primary;
  }

  return authFetch<unknown>('/forget-password', {
    method: 'POST',
    body: payload,
  });
}

export async function resetPassword(
  newPassword: string,
  token: string
): Promise<AuthResult<unknown>> {
  return authFetch<unknown>('/reset-password', {
    method: 'POST',
    body: JSON.stringify({
      newPassword,
      token: token.trim(),
    }),
  });
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
  revokeOtherSessions: boolean
): Promise<AuthResult<unknown>> {
  return authFetch<unknown>('/change-password', {
    method: 'POST',
    body: JSON.stringify({
      currentPassword,
      newPassword,
      revokeOtherSessions,
    }),
  });
}

function normalizeSessionItem(raw: unknown): NeonSessionItem | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  const token = typeof obj.token === 'string' ? obj.token : '';
  const id = typeof obj.id === 'string' ? obj.id : token;
  if (!id && !token) {
    return null;
  }
  return {
    id,
    token,
    userId: typeof obj.userId === 'string' ? obj.userId : undefined,
    expiresAt: typeof obj.expiresAt === 'string' ? obj.expiresAt : undefined,
    createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : undefined,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : undefined,
    ipAddress: typeof obj.ipAddress === 'string' ? obj.ipAddress : null,
    userAgent: typeof obj.userAgent === 'string' ? obj.userAgent : null,
  };
}

export async function listSessions(): Promise<AuthResult<NeonSessionItem[]>> {
  const res = await authFetch<unknown>('/list-sessions', { method: 'GET' });
  if (!res.ok) {
    return {
      ok: false,
      data: null,
      code: res.code,
      status: res.status,
      error: res.error,
    };
  }

  const rawList = Array.isArray(res.data)
    ? res.data
    : res.data &&
        typeof res.data === 'object' &&
        Array.isArray((res.data as Record<string, unknown>).sessions)
      ? ((res.data as Record<string, unknown>).sessions as unknown[])
      : [];

  const items = rawList
    .map(normalizeSessionItem)
    .filter((item): item is NeonSessionItem => item !== null);

  return {
    ok: true,
    data: items,
    status: res.status,
  };
}

export async function revokeSession(token: string): Promise<AuthResult<unknown>> {
  return authFetch<unknown>('/revoke-session', {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
}

export async function revokeOtherSessions(): Promise<AuthResult<unknown>> {
  return authFetch<unknown>('/revoke-other-sessions', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}
