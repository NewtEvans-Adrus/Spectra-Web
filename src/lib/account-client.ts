import {
  getNeonConfig,
  getSession,
  sanitizeReturnPath,
  signInWithEmail,
  signOut,
  signUpWithEmail,
  type SessionData,
} from './neon-auth';

function isEn(): boolean {
  return document.documentElement.dataset.lang === 'en';
}

function showMessage(
  el: HTMLElement | null,
  tone: 'error' | 'success' | 'warning',
  ru: string,
  en: string
) {
  if (!el) return;
  el.dataset.tone = tone;
  el.textContent = isEn() ? en : ru;
  el.classList.remove('is-hidden');
}

function clearMessage(el: HTMLElement | null) {
  if (!el) return;
  el.classList.add('is-hidden');
  el.textContent = '';
}

export function initAccountPage() {
  const config = getNeonConfig();
  const authView = document.getElementById('account-auth-view');
  const dashboardView = document.getElementById('account-dashboard-view');
  const tabSignin = document.getElementById('tab-signin');
  const tabSignup = document.getElementById('tab-signup');
  const formSignin = document.getElementById('panel-signin') as HTMLFormElement | null;
  const formSignup = document.getElementById('panel-signup') as HTMLFormElement | null;
  const feedbackEl = document.getElementById('auth-feedback');
  const dashFeedbackEl = document.getElementById('dashboard-feedback');
  const profileNameEl = document.getElementById('profile-name');
  const profileEmailEl = document.getElementById('profile-email');
  const profileIdEl = document.getElementById('profile-id');
  const signoutBtn = document.getElementById('btn-signout') as HTMLButtonElement | null;
  const returnLauncherBtn = document.getElementById(
    'btn-return-launcher'
  ) as HTMLAnchorElement | null;

  const returnTo = sanitizeReturnPath(new URLSearchParams(window.location.search).get('returnTo'));

  function switchTab(mode: 'signin' | 'signup') {
    const isSignin = mode === 'signin';
    tabSignin?.setAttribute('aria-selected', String(isSignin));
    tabSignup?.setAttribute('aria-selected', String(!isSignin));
    formSignin?.classList.toggle('is-hidden', !isSignin);
    formSignup?.classList.toggle('is-hidden', isSignin);
    clearMessage(feedbackEl);
  }

  function renderSession(sessionData: SessionData | null) {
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

  tabSignin?.addEventListener('click', () => switchTab('signin'));
  tabSignup?.addEventListener('click', () => switchTab('signup'));

  formSignin?.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!config.isAuthConfigured) {
      showMessage(
        feedbackEl,
        'warning',
        'Сервер Neon Auth ещё не привязан: задайте PUBLIC_NEON_AUTH_URL в .env или GitHub Repository Variables.',
        'Neon Auth server is not linked yet: set PUBLIC_NEON_AUTH_URL in .env or GitHub Repository Variables.'
      );
      return;
    }

    const formData = new FormData(formSignin);
    const email = String(formData.get('email') || '');
    const password = String(formData.get('password') || '');
    const submitBtn = document.getElementById('btn-signin-submit') as HTMLButtonElement | null;
    if (submitBtn) submitBtn.disabled = true;
    clearMessage(feedbackEl);

    const res = await signInWithEmail(email, password);
    if (submitBtn) submitBtn.disabled = false;

    if (!res.ok || !res.data) {
      showMessage(
        feedbackEl,
        'error',
        `Не удалось войти: ${res.error || 'проверьте email и пароль.'}`,
        `Sign-in failed: ${res.error || 'check your email and password.'}`
      );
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
      showMessage(
        feedbackEl,
        'warning',
        'Сервер Neon Auth ещё не привязан: задайте PUBLIC_NEON_AUTH_URL в .env или GitHub Repository Variables.',
        'Neon Auth server is not linked yet: set PUBLIC_NEON_AUTH_URL in .env or GitHub Repository Variables.'
      );
      return;
    }

    const formData = new FormData(formSignup);
    const name = String(formData.get('name') || '');
    const email = String(formData.get('email') || '');
    const password = String(formData.get('password') || '');
    const submitBtn = document.getElementById('btn-signup-submit') as HTMLButtonElement | null;
    if (submitBtn) submitBtn.disabled = true;
    clearMessage(feedbackEl);

    const res = await signUpWithEmail(email, password, name);
    if (submitBtn) submitBtn.disabled = false;

    if (!res.ok || !res.data) {
      showMessage(
        feedbackEl,
        'error',
        `Не удалось создать аккаунт: ${res.error || 'проверьте введённые данные.'}`,
        `Registration failed: ${res.error || 'please check the entered fields.'}`
      );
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
    signoutBtn.disabled = true;
    const res = await signOut();
    signoutBtn.disabled = false;
    if (!res.ok) {
      showMessage(
        dashFeedbackEl,
        'error',
        `Ошибка при выходе: ${res.error || 'попробуйте снова.'}`,
        `Sign-out failed: ${res.error || 'please try again.'}`
      );
      return;
    }
    renderSession(null);
    showMessage(
      feedbackEl,
      'success',
      'Вы успешно вышли из Spectra Account.',
      'You have been signed out of Spectra Account.'
    );
  });

  if (config.isAuthConfigured) {
    getSession().then((res) => {
      if (res.ok && res.data) {
        renderSession(res.data);
      }
    });
  }
}
