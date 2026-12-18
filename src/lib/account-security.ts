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
  formatEndpointError,
  isEn,
  setButtonLoading,
  showMessage,
} from './account-ui';

export interface AccountSecurityOptions {
  config: NeonConfig;
  getCurrentSession: () => SessionData | null;
  onSessionRefresh: () => Promise<void>;
  onResetSuccess: () => void;
}

function formatUserAgent(ua?: string | null): string {
  if (!ua) return isEn() ? 'Unknown device' : 'Неизвестное устройство';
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
            : isEn()
              ? 'Browser'
              : 'Браузер';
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
  return date.toLocaleString(isEn() ? 'en-US' : 'ru-RU', {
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
      emailBadgeEl.textContent = verified
        ? isEn()
          ? 'Email verified'
          : 'Email подтверждён'
        : isEn()
          ? 'Email not verified'
          : 'Email не подтверждён';
    }
    verifyBoxEl?.classList.toggle('is-hidden', verified);
    clearMessage(verifyFeedbackEl);
  }

  copyIdBtn?.addEventListener('click', async () => {
    const idText = getCurrentSession()?.user.id;
    if (!idText) return;
    try {
      await navigator.clipboard.writeText(idText);
      const prev = copyIdBtn.textContent || '';
      copyIdBtn.textContent = isEn() ? 'Copied' : 'Скопировано';
      setTimeout(() => {
        copyIdBtn.textContent = prev;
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
      const msg = formatEndpointError(
        res,
        'Не удалось подтвердить код',
        'Failed to verify code'
      );
      showMessage(verifyFeedbackEl, 'error', msg.ru, msg.en);
      return;
    }

    if (codeInput) codeInput.value = '';
    showMessage(
      verifyFeedbackEl,
      'success',
      'Email успешно подтверждён!',
      'Email verified successfully!'
    );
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
      const msg = formatEndpointError(
        res,
        'Не удалось отправить код повторно',
        'Failed to resend verification code'
      );
      showMessage(verifyFeedbackEl, 'error', msg.ru, msg.en);
      return;
    }

    showMessage(
      verifyFeedbackEl,
      'success',
      'Письмо с кодом подтверждения отправлено на ваш Email.',
      'Verification email / code has been sent to your inbox.'
    );
  });

  forgotForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!config.isAuthConfigured) {
      showMessage(
        authFeedbackEl,
        'warning',
        'Сервер Neon Auth ещё не привязан.',
        'Neon Auth server is not linked yet.'
      );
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
      const msg = formatEndpointError(
        res,
        'Не удалось запросить сброс пароля',
        'Failed to request password reset'
      );
      showMessage(authFeedbackEl, 'error', msg.ru, msg.en);
      return;
    }

    showMessage(
      authFeedbackEl,
      'success',
      'Если аккаунт с таким Email существует, мы отправили ссылку для сброса пароля.',
      'If an account with this email exists, a password reset link has been sent.'
    );
  });

  resetForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!config.isAuthConfigured) return;

    const token = new URLSearchParams(window.location.search).get('token') || '';
    const newPassInput = document.getElementById('reset-password') as HTMLInputElement | null;
    const newPassword = newPassInput?.value || '';

    if (newPassword.length < 8) {
      showMessage(
        authFeedbackEl,
        'error',
        'Пароль должен содержать минимум 8 символов.',
        'Password must be at least 8 characters long.'
      );
      return;
    }
    if (!validateResetConfirm()) {
      showMessage(
        authFeedbackEl,
        'error',
        'Пароли не совпадают.',
        'Passwords do not match.'
      );
      return;
    }

    const submitBtn = document.getElementById('btn-reset-submit') as HTMLButtonElement | null;
    setButtonLoading(submitBtn, true);
    clearMessage(authFeedbackEl);

    const res = await resetPassword(newPassword, token);
    setButtonLoading(submitBtn, false);

    if (!res.ok) {
      const msg = formatEndpointError(
        res,
        'Не удалось сбросить пароль',
        'Failed to reset password'
      );
      showMessage(authFeedbackEl, 'error', msg.ru, msg.en);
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
      showMessage(
        changePassFeedbackEl,
        'error',
        'Новый пароль должен содержать минимум 8 символов.',
        'New password must be at least 8 characters long.'
      );
      return;
    }
    if (!validateChangeConfirm()) {
      showMessage(
        changePassFeedbackEl,
        'error',
        'Новый пароль и подтверждение не совпадают.',
        'New password and confirmation do not match.'
      );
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
      const msg = formatEndpointError(
        res,
        'Не удалось изменить пароль',
        'Failed to change password'
      );
      showMessage(changePassFeedbackEl, 'error', msg.ru, msg.en);
      return;
    }

    changePassForm.reset();
    showMessage(
      changePassFeedbackEl,
      'success',
      'Пароль успешно обновлён.',
      'Password updated successfully.'
    );
  });

  function renderSessionsList(items: NeonSessionItem[]) {
    if (!sessionsListEl) return;
    sessionsListEl.textContent = '';

    if (items.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'muted';
      empty.textContent = isEn() ? 'No active sessions found.' : 'Активных сессий не найдено.';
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
        badge.textContent = isEn() ? 'Current' : 'Текущая';
        title.appendChild(badge);
      }

      const meta = document.createElement('div');
      meta.className = 'session-meta muted';
      const created = formatSessionDate(item.createdAt);
      meta.textContent = isEn() ? `Created: ${created}` : `Создана: ${created}`;

      info.append(title, meta);
      row.appendChild(info);

      if (!isCurrent && item.token) {
        const revokeBtn = document.createElement('button');
        revokeBtn.type = 'button';
        revokeBtn.className = 'btn btn-mini';
        revokeBtn.textContent = isEn() ? 'Revoke' : 'Завершить';
        revokeBtn.addEventListener('click', async () => {
          setButtonLoading(revokeBtn, true);
          const res = await revokeSession(item.token);
          setButtonLoading(revokeBtn, false);
          if (!res.ok) {
            const msg = formatEndpointError(
              res,
              'Не удалось завершить сессию',
              'Failed to revoke session'
            );
            showMessage(sessionsFeedbackEl, 'error', msg.ru, msg.en);
            return;
          }
          await loadSessions();
        });
        row.appendChild(revokeBtn);
      }

      sessionsListEl.appendChild(row);
    });
  }

  async function loadSessions() {
    if (!config.isAuthConfigured) return;
    setButtonLoading(loadSessionsBtn, true);
    clearMessage(sessionsFeedbackEl);

    const res = await listSessions();
    setButtonLoading(loadSessionsBtn, false);

    if (!res.ok || !res.data) {
      const msg = formatEndpointError(
        res,
        'Не удалось загрузить активные сессии',
        'Failed to load active sessions'
      );
      showMessage(sessionsFeedbackEl, 'error', msg.ru, msg.en);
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
      const msg = formatEndpointError(
        res,
        'Не удалось завершить другие сессии',
        'Failed to revoke other sessions'
      );
      showMessage(sessionsFeedbackEl, 'error', msg.ru, msg.en);
      return;
    }

    showMessage(
      sessionsFeedbackEl,
      'success',
      'Все остальные сессии завершены.',
      'All other sessions have been signed out.'
    );
    await loadSessions();
  });

  return {
    onSessionChanged(sessionData: SessionData | null) {
      renderVerificationState(sessionData);
      if (!sessionData && sessionsListEl) {
        sessionsListEl.textContent = '';
      }
    },
  };
}
