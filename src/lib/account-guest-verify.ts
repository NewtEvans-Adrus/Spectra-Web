import {
  getSession,
  sendVerificationOtp,
  verifyEmailOtp,
  type AuthResult,
  type NeonConfig,
  type SessionData,
} from './neon-auth';
import {
  clearMessage,
  formatEndpointError,
  isEn,
  setButtonLoading,
  showMessage,
} from './account-ui';

export function isEmailNotVerifiedError(res: AuthResult<unknown>): boolean {
  if (res.serverCode?.toUpperCase() === 'EMAIL_NOT_VERIFIED') {
    return true;
  }
  if (res.status === 403) {
    return true;
  }
  return /not\s+verified/i.test(res.error || '');
}

export interface GuestVerifyOptions {
  config: NeonConfig;
  feedbackEl: HTMLElement | null;
  onOpenVerify: (email: string) => void;
  onVerified: (email: string, session: SessionData | null) => void;
}

export function initGuestVerifyPanel(opts: GuestVerifyOptions) {
  const { config, feedbackEl, onOpenVerify, onVerified } = opts;

  const formVerify = document.getElementById('panel-verify-guest') as HTMLFormElement | null;
  const emailInput = document.getElementById('guest-verify-email') as HTMLInputElement | null;
  const otpInput = document.getElementById('guest-verify-otp') as HTMLInputElement | null;
  const submitBtn = document.getElementById('btn-guest-verify-submit') as HTMLButtonElement | null;
  const resendBtn = document.getElementById('btn-guest-resend-otp') as HTMLButtonElement | null;
  const verifyCtaBox = document.getElementById('auth-verify-cta');
  const openFromErrorBtn = document.getElementById(
    'btn-open-verify-from-error'
  ) as HTMLButtonElement | null;

  let pendingEmail = '';
  let cooldownTimer: number | null = null;
  let cooldownLeft = 0;

  function setResendButtonText(seconds: number) {
    if (!resendBtn) return;
    if (seconds > 0) {
      resendBtn.disabled = true;
      resendBtn.textContent = isEn()
        ? `Resend code (${seconds}s)`
        : `Отправить повторно (${seconds}с)`;
    } else {
      resendBtn.disabled = false;
      resendBtn.textContent = isEn() ? 'Resend code' : 'Отправить код повторно';
    }
  }

  function startResendCooldown(seconds = 60) {
    if (cooldownTimer !== null) {
      window.clearInterval(cooldownTimer);
    }
    cooldownLeft = seconds;
    setResendButtonText(cooldownLeft);
    cooldownTimer = window.setInterval(() => {
      cooldownLeft -= 1;
      if (cooldownLeft <= 0) {
        if (cooldownTimer !== null) {
          window.clearInterval(cooldownTimer);
          cooldownTimer = null;
        }
        setResendButtonText(0);
      } else {
        setResendButtonText(cooldownLeft);
      }
    }, 1000);
  }

  function prefillEmail(email: string) {
    const clean = email.trim();
    if (clean) {
      pendingEmail = clean;
      if (emailInput) emailInput.value = clean;
    }
  }

  function showErrorVerifyCta(email: string) {
    pendingEmail = email.trim();
    verifyCtaBox?.classList.remove('is-hidden');
  }

  function hideErrorVerifyCta() {
    verifyCtaBox?.classList.add('is-hidden');
  }

  openFromErrorBtn?.addEventListener('click', () => {
    hideErrorVerifyCta();
    onOpenVerify(pendingEmail);
  });

  formVerify?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!config.isAuthConfigured) {
      showMessage(
        feedbackEl,
        'warning',
        'Сервер Neon Auth ещё не привязан.',
        'Neon Auth server is not linked yet.'
      );
      return;
    }

    const email = (emailInput?.value || '').trim();
    const otp = (otpInput?.value || '').trim();
    if (!email || !otp) return;

    setButtonLoading(submitBtn, true);
    clearMessage(feedbackEl);

    const res = await verifyEmailOtp(email, otp);
    setButtonLoading(submitBtn, false);

    if (!res.ok) {
      const msg = formatEndpointError(
        res,
        'Не удалось подтвердить Email',
        'Failed to verify email'
      );
      showMessage(feedbackEl, 'error', msg.ru, msg.en);
      return;
    }

    if (otpInput) otpInput.value = '';
    const sessionRes = await getSession();
    const activeSession = sessionRes.ok ? sessionRes.data : null;
    onVerified(email, activeSession);
  });

  resendBtn?.addEventListener('click', async () => {
    if (!config.isAuthConfigured || cooldownLeft > 0) return;

    const email = (emailInput?.value || '').trim();
    if (!email) {
      showMessage(
        feedbackEl,
        'warning',
        'Укажите Email для отправки кода подтверждения.',
        'Please enter your email to send a verification code.'
      );
      return;
    }

    setButtonLoading(resendBtn, true);
    clearMessage(feedbackEl);

    const callbackUrl = `${window.location.origin}${window.location.pathname}`;
    const res = await sendVerificationOtp(email, callbackUrl);
    setButtonLoading(resendBtn, false);

    if (!res.ok) {
      const msg = formatEndpointError(
        res,
        'Не удалось отправить код повторно',
        'Failed to resend verification code'
      );
      showMessage(feedbackEl, 'error', msg.ru, msg.en);
      return;
    }

    startResendCooldown(60);
    showMessage(
      feedbackEl,
      'success',
      'Код подтверждения отправлен на указанный Email.',
      'Verification code has been sent to the specified email.'
    );
  });

  return {
    prefillEmail,
    showErrorVerifyCta,
    hideErrorVerifyCta,
  };
}
