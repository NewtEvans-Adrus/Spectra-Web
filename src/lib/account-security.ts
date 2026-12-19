import { getActiveBcp47, getActiveLocale, t } from '../i18n';
import { onLocaleChange } from '../i18n/dom';
import {
  changePassword,
  listSessions,
  requestPasswordReset,
  resetPassword,
  revokeOtherSessions,
  revokeSession,
  sendVerificationOtp,
  verifyEmailOtp,
  type NeonConfig,
  type NeonSessionItem,
  type SessionData,
} from './neon-auth';
import {
  bindPasswordConfirmCheck,
  bindPasswordStrengthMeter,
  clearMessage,
  setButtonLoading,
  showEndpointError,
  showMessageKey,
} from './account-ui';

export interface AccountSecurityOptions {
  config: NeonConfig;
  getCurrentSession: () => SessionData | null;
  onSessionRefresh: () => Promise<void>;
  onResetSuccess: () => void;
}

function formatUserAgent(ua?: string | null): string {
  const locale = getActiveLocale();
  if (!ua) return t(locale, 'accountJs.unknownDevice');
  const browser = /Edg\//i.test(ua)
    ? 'Edge'
    : /OPR\//i.test(ua)
      ? 'Opera'
      : /Chrome\//i.test(ua)
        ? 'Chrome'
        : /Firefox\//i.test(ua)
          ? 'Firefox'
          : /Safari\//i.test(ua)
            ? 'Safari'
            : t(locale, 'accountJs.browserFallback');
  const os = /Windows/i.test(ua)
    ? 'Windows'
    : /Android/i.test(ua)
      ? 'Android'
      : /iPhone|iPad/i.test(ua)
        ? 'iOS'
        : /Mac OS X/i.test(ua)
          ? 'macOS'
          : /Linux/i.test(ua)
            ? 'Linux'
            : '';
  return os ? `${browser} · ${os}` : browser;
}

function formatSessionDate(raw?: string): string {
  if (!raw) return '—';
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleString(getActiveBcp47(), {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function initAccountSecurity(opts: AccountSecurityOptions) {
  const { config, getCurrentSession, onSessionRefresh, onResetSuccess } = opts;

  const emailBadgeEl = document.getElementById('profile-email-badge');
  const verifyBoxEl = document.getElementById('email-verify-box');
  const verifyForm = document.getElementById('form-verify-email') as HTMLFormElement | null;
  const verifyFeedbackEl = document.getElementById('verify-email-feedback');
  const resendOtpBtn = document.getElementById('btn-resend-otp') as HTMLButtonElement | null;
  const copyIdBtn = document.getElementById('btn-copy-id') as HTMLButtonElement | null;

  const forgotForm = document.getElementById('panel-forgot') as HTMLFormElement | null;
  const resetForm = document.getElementById('panel-reset') as HTMLFormElement | null;
  const authFeedbackEl = document.getElementById('auth-feedback');

  const changePassForm = document.getElementById('form-change-password') as HTMLFormElement | null;
  const changePassFeedbackEl = document.getElementById('change-password-feedback');

  const loadSessionsBtn = document.getElementById('btn-load-sessions') as HTMLButtonElement | null;
  const revokeOtherBtn = document.getElementById(
    'btn-revoke-other-sessions'
  ) as HTMLButtonElement | null;
  const sessionsListEl = document.getElementById('sessions-list');
  const sessionsFeedbackEl = document.getElementById('sessions-feedback');

  let lastSessions: NeonSessionItem[] | null = null;

  bindPasswordStrengthMeter('reset-password', 'reset-password-strength');
  const validateResetConfirm = bindPasswordConfirmCheck(
    'reset-password',
    'reset-password-confirm',
    'reset-password-confirm-hint'
  );

  bindPasswordStrengthMeter('change-new-password', 'change-password-strength');
  const validateChangeConfirm = bindPasswordConfirmCheck(
    'change-new-password',
    'change-confirm-password',
    'change-confirm-hint'
  );

  function renderVerificationState(sessionData: SessionData | null) {
    if (!sessionData) return;
    const verified = Boolean(sessionData.user.emailVerified);
    if (emailBadgeEl) {
      emailBadgeEl.dataset.verified = verified ? 'true' : 'false';
      const badgeKey = verified
        ? 'accountJs.emailVerifiedBadge'
        : 'accountJs.emailNotVerifiedBadge';
      emailBadgeEl.dataset.i18nKey = badgeKey;
      emailBadgeEl.textContent = t(getActiveLocale(), badgeKey);
    }
    verifyBoxEl?.classList.toggle('is-hidden', verified);
    clearMessage(verifyFeedbackEl);
  }

  copyIdBtn?.addEventListener('click', async () => {
    const idText = getCurrentSession()?.user.id;
    if (!idText) return;
    try {
      await navigator.clipboard.writeText(idText);
      copyIdBtn.textContent = t(getActiveLocale(), 'accountJs.copied');
      setTimeout(() => {
        copyIdBtn.textContent = t(getActiveLocale(), 'account.copyId');
      }, 1600);
    } catch {
      // Clipboard API unavailable
    }
  });

  verifyForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const session = getCurrentSession();
    if (!config.isAuthConfigured || !session?.user.email) return;

    const codeInput = document.getElementById('verify-otp-code') as HTMLInputElement | null;
    const otp = (codeInput?.value || '').trim();
    if (!otp) return;

    const submitBtn = document.getElementById('btn-verify-otp-submit') as HTMLButtonElement | null;
    setButtonLoading(submitBtn, true);
    clearMessage(verifyFeedbackEl);

    const res = await verifyEmailOtp(session.user.email, otp);
    setButtonLoading(submitBtn, false);

    if (!res.ok) {
      showEndpointError(verifyFeedbackEl, res, 'accountJs.verifyCodeFailed');
      return;
    }

    if (codeInput) codeInput.value = '';
    showMessageKey(verifyFeedbackEl, 'success', 'accountJs.verifyEmailSuccess');
    await onSessionRefresh();
  });

  resendOtpBtn?.addEventListener('click', async () => {
    const session = getCurrentSession();
    if (!config.isAuthConfigured || !session?.user.email) return;

    setButtonLoading(resendOtpBtn, true);
    clearMessage(verifyFeedbackEl);

    const callbackUrl = `${window.location.origin}${window.location.pathname}`;
    const res = await sendVerificationOtp(session.user.email, callbackUrl);
    setButtonLoading(resendOtpBtn, false);

    if (!res.ok) {
      showEndpointError(verifyFeedbackEl, res, 'accountJs.resendCodeFailed');
      return;
    }

    showMessageKey(verifyFeedbackEl, 'success', 'accountJs.resendCodeSuccess');
  });

  forgotForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!config.isAuthConfigured) {
      showMessageKey(authFeedbackEl, 'warning', 'accountJs.neonNotLinked');
      return;
    }

    const emailInput = document.getElementById('forgot-email') as HTMLInputElement | null;
    const email = (emailInput?.value || '').trim();
    if (!email) return;

    const submitBtn = document.getElementById('btn-forgot-submit') as HTMLButtonElement | null;
    setButtonLoading(submitBtn, true);
    clearMessage(authFeedbackEl);

    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    const res = await requestPasswordReset(email, redirectTo);
    setButtonLoading(submitBtn, false);

    if (!res.ok) {
      showEndpointError(authFeedbackEl, res, 'accountJs.forgotFailed');
      return;
    }

    showMessageKey(authFeedbackEl, 'success', 'accountJs.forgotSuccess');
  });

  resetForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!config.isAuthConfigured) return;

    const token = new URLSearchParams(window.location.search).get('token') || '';
    const newPassInput = document.getElementById('reset-password') as HTMLInputElement | null;
    const newPassword = newPassInput?.value || '';

    if (newPassword.length < 8) {
      showMessageKey(authFeedbackEl, 'error', 'accountJs.passwordMin8Err');
      return;
    }
    if (!validateResetConfirm()) {
      showMessageKey(authFeedbackEl, 'error', 'accountJs.confirmMismatch');
      return;
    }

    const submitBtn = document.getElementById('btn-reset-submit') as HTMLButtonElement | null;
    setButtonLoading(submitBtn, true);
    clearMessage(authFeedbackEl);

    const res = await resetPassword(newPassword, token);
    setButtonLoading(submitBtn, false);

    if (!res.ok) {
      showEndpointError(authFeedbackEl, res, 'accountJs.resetFailed');
      return;
    }

    resetForm.reset();
    const cleanUrl = `${window.location.pathname}${window.location.hash}`;
    window.history.replaceState({}, document.title, cleanUrl);
    onResetSuccess();
  });

  changePassForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!config.isAuthConfigured) return;

    const formData = new FormData(changePassForm);
    const currentPassword = String(formData.get('currentPassword') || '');
    const newPassword = String(formData.get('newPassword') || '');
    const revokeOthers = Boolean(formData.get('revokeOtherSessions'));

    if (newPassword.length < 8) {
      showMessageKey(changePassFeedbackEl, 'error', 'accountJs.changePassMin8');
      return;
    }
    if (!validateChangeConfirm()) {
      showMessageKey(changePassFeedbackEl, 'error', 'accountJs.changePassMismatch');
      return;
    }

    const submitBtn = document.getElementById(
      'btn-change-password-submit'
    ) as HTMLButtonElement | null;
    setButtonLoading(submitBtn, true);
    clearMessage(changePassFeedbackEl);

    const res = await changePassword(currentPassword, newPassword, revokeOthers);
    setButtonLoading(submitBtn, false);

    if (!res.ok) {
      showEndpointError(changePassFeedbackEl, res, 'accountJs.changePassFailed');
      return;
    }

    changePassForm.reset();
    showMessageKey(changePassFeedbackEl, 'success', 'accountJs.changePassSuccess');
  });

  function renderSessionsList(items: NeonSessionItem[]) {
    lastSessions = items;
    if (!sessionsListEl) return;
    sessionsListEl.textContent = '';
    const locale = getActiveLocale();

    if (items.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'muted';
      empty.textContent = t(locale, 'accountJs.noSessions');
      sessionsListEl.appendChild(empty);
      return;
    }

    const current = getCurrentSession()?.session;
    items.forEach((item) => {
      const isCurrent = Boolean(
        (current?.id && item.id === current.id) ||
          (current?.token && item.token === current.token)
      );

      const row = document.createElement('div');
      row.className = 'session-item';

      const info = document.createElement('div');
      info.className = 'session-info';

      const title = document.createElement('div');
      title.className = 'session-title';
      title.textContent = formatUserAgent(item.userAgent);
      if (item.userAgent) title.title = item.userAgent;

      if (isCurrent) {
        const badge = document.createElement('span');
        badge.className = 'badge badge-verified';
        badge.textContent = t(locale, 'accountJs.sessionCurrent');
        title.appendChild(badge);
      }

      const meta = document.createElement('div');
      meta.className = 'session-meta muted';
      const created = formatSessionDate(item.createdAt);
      meta.textContent = t(locale, 'accountJs.sessionCreated', { date: created });

      info.append(title, meta);
      row.appendChild(info);

      if (!isCurrent && item.token) {
        const revokeBtn = document.createElement('button');
        revokeBtn.type = 'button';
        revokeBtn.className = 'btn btn-mini';
        revokeBtn.textContent = t(locale, 'accountJs.revokeBtn');
        revokeBtn.addEventListener('click', async () => {
          setButtonLoading(revokeBtn, true);
          const res = await revokeSession(item.token);
          setButtonLoading(revokeBtn, false);
          if (!res.ok) {
            showEndpointError(sessionsFeedbackEl, res, 'accountJs.revokeFailed');
            return;
          }
          await loadSessions();
        });
        row.appendChild(revokeBtn);
      }

      sessionsListEl.appendChild(row);
    });
  }

  onLocaleChange(() => {
    if (lastSessions) {
      renderSessionsList(lastSessions);
    }
  });

  async function loadSessions() {
    if (!config.isAuthConfigured) return;
    setButtonLoading(loadSessionsBtn, true);
    clearMessage(sessionsFeedbackEl);

    const res = await listSessions();
    setButtonLoading(loadSessionsBtn, false);

    if (!res.ok || !res.data) {
      showEndpointError(sessionsFeedbackEl, res, 'accountJs.loadSessionsFailed');
      return;
    }

    renderSessionsList(res.data);
  }

  loadSessionsBtn?.addEventListener('click', () => {
    void loadSessions();
  });

  revokeOtherBtn?.addEventListener('click', async () => {
    if (!config.isAuthConfigured) return;
    setButtonLoading(revokeOtherBtn, true);
    clearMessage(sessionsFeedbackEl);

    const res = await revokeOtherSessions();
    setButtonLoading(revokeOtherBtn, false);

    if (!res.ok) {
      showEndpointError(sessionsFeedbackEl, res, 'accountJs.revokeOthersFailed');
      return;
    }

    showMessageKey(sessionsFeedbackEl, 'success', 'accountJs.revokeOthersSuccess');
    await loadSessions();
  });

  return {
    onSessionChanged(sessionData: SessionData | null) {
      renderVerificationState(sessionData);
      if (!sessionData && sessionsListEl) {
        lastSessions = null;
        sessionsListEl.textContent = '';
      }
    },
  };
}
