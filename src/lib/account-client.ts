import {
  getNeonConfig,
  getSession,
  sanitizeReturnPath,
  signInWithEmail,
  signOut,
  signUpWithEmail,
  type SessionData,
} from './neon-auth';
import { initAccountSecurity } from './account-security';
import { initAccountCloud } from './account-cloud';
import { initGuestVerifyPanel, isEmailNotVerifiedError } from './account-guest-verify';
import {
  bindPasswordConfirmCheck,
  bindPasswordStrengthMeter,
  clearMessage,
  initPasswordToggles,
  setButtonLoading,
  showMessageKey,
} from './account-ui';

type AuthPanelMode = 'signin' | 'signup' | 'forgot' | 'reset' | 'verify';

export function initAccountPage() {
  const config = getNeonConfig();
  const authView = document.getElementById('account-auth-view');
  const dashboardView = document.getElementById('account-dashboard-view');
  const authTabsEl = document.getElementById('auth-tabs');
  const tabSignin = document.getElementById('tab-signin');
  const tabSignup = document.getElementById('tab-signup');
  const formSignin = document.getElementById('panel-signin') as HTMLFormElement | null;
  const formSignup = document.getElementById('panel-signup') as HTMLFormElement | null;
  const formForgot = document.getElementById('panel-forgot') as HTMLFormElement | null;
  const formReset = document.getElementById('panel-reset') as HTMLFormElement | null;
  const formVerifyGuest = document.getElementById('panel-verify-guest') as HTMLFormElement | null;
  const btnForgotToggle = document.getElementById('btn-forgot-toggle');
  const btnVerifyToggle = document.getElementById('btn-verify-toggle');
  const btnBackToSignin = document.getElementById('btn-back-signin');
  const btnGuestBackSignin = document.getElementById('btn-guest-back-signin');
  const btnCancelReset = document.getElementById('btn-cancel-reset');
  const signinEmailInput = document.getElementById('signin-email') as HTMLInputElement | null;

  const feedbackEl = document.getElementById('auth-feedback');
  const dashFeedbackEl = document.getElementById('dashboard-feedback');
  const profileNameEl = document.getElementById('profile-name');
  const profileEmailEl = document.getElementById('profile-email');
  const profileIdEl = document.getElementById('profile-id');
  const signoutBtn = document.getElementById('btn-signout') as HTMLButtonElement | null;
  const returnLauncherBtn = document.getElementById(
    'btn-return-launcher'
  ) as HTMLAnchorElement | null;

  const params = new URLSearchParams(window.location.search);
  const returnTo = sanitizeReturnPath(params.get('returnTo'));
  const resetToken = params.get('token')?.trim() || '';
  const requestedMode = (params.get('mode') || '').trim().toLowerCase();

  let currentSession: SessionData | null = null;

  initPasswordToggles();
  bindPasswordStrengthMeter('signup-password', 'signup-password-strength');
  const validateSignupConfirm = bindPasswordConfirmCheck(
    'signup-password',
    'signup-password-confirm',
    'signup-confirm-hint'
  );

  function switchMode(mode: AuthPanelMode) {
    const showTabs = mode === 'signin' || mode === 'signup';
    authTabsEl?.classList.toggle('is-hidden', !showTabs);
    tabSignin?.setAttribute('aria-selected', String(mode === 'signin'));
    tabSignup?.setAttribute('aria-selected', String(mode === 'signup'));
    formSignin?.classList.toggle('is-hidden', mode !== 'signin');
    formSignup?.classList.toggle('is-hidden', mode !== 'signup');
    formForgot?.classList.toggle('is-hidden', mode !== 'forgot');
    formReset?.classList.toggle('is-hidden', mode !== 'reset');
    formVerifyGuest?.classList.toggle('is-hidden', mode !== 'verify');
    guestVerify.hideErrorVerifyCta();
    clearMessage(feedbackEl);
  }

  function openGuestVerify(email?: string) {
    const prefill = (email || signinEmailInput?.value || '').trim();
    guestVerify.prefillEmail(prefill);
    switchMode('verify');
  }

  const guestVerify = initGuestVerifyPanel({
    config,
    feedbackEl,
    onOpenVerify: (email) => openGuestVerify(email),
    onVerified: (email, session) => {
      if (session && session.user.emailVerified) {
        if (returnTo) {
          window.location.assign(returnTo);
          return;
        }
        renderSession(session);
        return;
      }
      if (signinEmailInput && email) {
        signinEmailInput.value = email;
      }
      switchMode('signin');
      showMessageKey(feedbackEl, 'success', 'accountJs.emailVerifiedToast');
    },
  });

  async function refreshSession() {
    if (!config.isAuthConfigured) return;
    const res = await getSession();
    if (res.ok) {
      renderSession(res.data);
    }
  }

  const security = initAccountSecurity({
    config,
    getCurrentSession: () => currentSession,
    onSessionRefresh: refreshSession,
    onResetSuccess: () => {
      switchMode('signin');
      showMessageKey(feedbackEl, 'success', 'accountJs.passwordResetToast');
    },
  });

  const cloud = initAccountCloud({
    config,
    getCurrentSession: () => currentSession,
    onProfileDisplayNameUpdated: (displayName) => {
      if (profileNameEl && displayName.trim()) {
        profileNameEl.textContent = displayName.trim();
      }
    },
  });

  function renderSession(sessionData: SessionData | null) {
    currentSession = sessionData;
    security.onSessionChanged(sessionData);
    cloud.onSessionChanged(sessionData);

    if (sessionData) {
      if (profileNameEl) {
        profileNameEl.textContent =
          sessionData.user.name || sessionData.user.email || 'Spectra User';
      }
      if (profileEmailEl) {
        profileEmailEl.textContent = sessionData.user.email || '—';
      }
      if (profileIdEl) {
        profileIdEl.textContent = sessionData.user.id;
      }
      if (returnLauncherBtn && returnTo) {
        returnLauncherBtn.href = returnTo;
        returnLauncherBtn.classList.remove('is-hidden');
      }
      authView?.classList.add('is-hidden');
      dashboardView?.classList.remove('is-hidden');
    } else {
      dashboardView?.classList.add('is-hidden');
      authView?.classList.remove('is-hidden');
    }
  }

  tabSignin?.addEventListener('click', () => switchMode('signin'));
  tabSignup?.addEventListener('click', () => switchMode('signup'));
  btnForgotToggle?.addEventListener('click', () => switchMode('forgot'));
  btnVerifyToggle?.addEventListener('click', () => openGuestVerify());
  btnBackToSignin?.addEventListener('click', () => switchMode('signin'));
  btnGuestBackSignin?.addEventListener('click', () => switchMode('signin'));
  btnCancelReset?.addEventListener('click', () => {
    const cleanUrl = `${window.location.pathname}${window.location.hash}`;
    window.history.replaceState({}, document.title, cleanUrl);
    switchMode('signin');
  });

  if (resetToken) {
    switchMode('reset');
  } else if (requestedMode === 'register' || requestedMode === 'signup') {
    switchMode('signup');
  }

  formSignin?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!config.isAuthConfigured) {
      showMessageKey(feedbackEl, 'warning', 'accountJs.neonNotLinked');
      return;
    }

    const formData = new FormData(formSignin);
    const email = String(formData.get('email') || '');
    const password = String(formData.get('password') || '');
    const submitBtn = document.getElementById('btn-signin-submit') as HTMLButtonElement | null;
    setButtonLoading(submitBtn, true);
    guestVerify.hideErrorVerifyCta();
    clearMessage(feedbackEl);

    const res = await signInWithEmail(email, password);
    setButtonLoading(submitBtn, false);

    if (!res.ok || !res.data) {
      if (isEmailNotVerifiedError(res)) {
        showMessageKey(feedbackEl, 'warning', 'accountJs.emailNotVerifiedSignin');
        guestVerify.showErrorVerifyCta(email);
        return;
      }
      showMessageKey(feedbackEl, 'error', 'accountJs.signinFailed', {
        error: res.error || 'invalid email or password',
      });
      return;
    }

    if (returnTo) {
      window.location.assign(returnTo);
      return;
    }
    renderSession(res.data);
  });

  formSignup?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!config.isAuthConfigured) {
      showMessageKey(feedbackEl, 'warning', 'accountJs.neonNotLinked');
      return;
    }

    const formData = new FormData(formSignup);
    const name = String(formData.get('name') || '');
    const email = String(formData.get('email') || '');
    const password = String(formData.get('password') || '');

    if (password.length < 8) {
      showMessageKey(feedbackEl, 'error', 'accountJs.passwordMin8Err');
      return;
    }

    if (!validateSignupConfirm()) {
      showMessageKey(feedbackEl, 'error', 'accountJs.passwordsMismatchErr');
      return;
    }

    const submitBtn = document.getElementById('btn-signup-submit') as HTMLButtonElement | null;
    setButtonLoading(submitBtn, true);
    clearMessage(feedbackEl);

    const res = await signUpWithEmail(email, password, name);
    setButtonLoading(submitBtn, false);

    if (!res.ok) {
      showMessageKey(feedbackEl, 'error', 'accountJs.signupFailed', {
        error: res.error || 'check input fields',
      });
      return;
    }

    if (!res.data || !res.data.user.emailVerified) {
      openGuestVerify(email);
      showMessageKey(feedbackEl, 'success', 'accountJs.signupVerifyPrompt');
      return;
    }

    if (returnTo) {
      window.location.assign(returnTo);
      return;
    }
    renderSession(res.data);
  });

  signoutBtn?.addEventListener('click', async () => {
    if (!config.isAuthConfigured) return;
    setButtonLoading(signoutBtn, true);
    const res = await signOut();
    setButtonLoading(signoutBtn, false);
    if (!res.ok) {
      showMessageKey(dashFeedbackEl, 'error', 'accountJs.signoutFailed', {
        error: res.error || 'retry',
      });
      return;
    }
    renderSession(null);
    showMessageKey(feedbackEl, 'success', 'accountJs.signoutSuccess');
  });

  if (config.isAuthConfigured && !resetToken) {
    void refreshSession();
  }
}
