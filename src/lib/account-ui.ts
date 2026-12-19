import { getActiveLocale, t, type TranslationVars } from '../i18n';
import { onLocaleChange } from '../i18n/dom';
import type { AuthResult } from './neon-auth';

export type StrengthLevel = 'empty' | 'weak' | 'medium' | 'strong';

export interface PasswordStrength {
  level: StrengthLevel;
  meetsMin: boolean;
  labelKey: string;
  hintKey: string;
  hintVars?: TranslationVars;
}

export interface LocalizedMessageSpec {
  key: string;
  vars?: TranslationVars;
}

export function isEn(): boolean {
  return getActiveLocale() !== 'ru';
}

export function showMessageKey(
  el: HTMLElement | null,
  tone: 'error' | 'success' | 'warning',
  key: string,
  vars?: TranslationVars
): void {
  if (!el) return;
  el.dataset.tone = tone;
  el.dataset.i18nKey = key;
  if (vars) {
    el.setAttribute('data-i18n-vars', JSON.stringify(vars));
  } else {
    el.removeAttribute('data-i18n-vars');
  }
  el.textContent = t(getActiveLocale(), key, vars);
  el.classList.remove('is-hidden');
}

export function clearMessage(el: HTMLElement | null): void {
  if (!el) return;
  el.classList.add('is-hidden');
  el.removeAttribute('data-i18n-key');
  el.removeAttribute('data-i18n-vars');
  el.textContent = '';
}

export function setButtonLoading(btn: HTMLButtonElement | null, loading: boolean): void {
  if (!btn) return;
  btn.disabled = loading;
  btn.dataset.loading = loading ? 'true' : 'false';
}

export function formatEndpointErrorKey(
  res: AuthResult<unknown>,
  fallbackKey: string
): LocalizedMessageSpec {
  if (res.status === 404) {
    return { key: 'accountJs.endpoint404' };
  }
  const detail = res.error?.trim();
  if (!detail) {
    return { key: fallbackKey };
  }
  return {
    key: fallbackKey,
    vars: { detail },
  };
}

export function formatEndpointErrorText(
  res: AuthResult<unknown>,
  fallbackKey: string
): string {
  const locale = getActiveLocale();
  if (res.status === 404) {
    return t(locale, 'accountJs.endpoint404');
  }
  const base = t(locale, fallbackKey);
  const detail = res.error?.trim();
  return detail ? `${base}: ${detail}` : base;
}

export function showEndpointError(
  el: HTMLElement | null,
  res: AuthResult<unknown>,
  fallbackKey: string
): void {
  if (!el) return;
  el.dataset.tone = 'error';
  el.removeAttribute('data-i18n-key');
  el.removeAttribute('data-i18n-vars');
  el.textContent = formatEndpointErrorText(res, fallbackKey);
  el.classList.remove('is-hidden');
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  if (!password) {
    return {
      level: 'empty',
      meetsMin: false,
      labelKey: '',
      hintKey: 'accountJs.strengthEmptyHint',
    };
  }

  const len = password.length;
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  const classes = [hasLower, hasUpper, hasDigit, hasSymbol].filter(Boolean).length;

  if (len < 8) {
    return {
      level: 'weak',
      meetsMin: false,
      labelKey: 'accountJs.strengthWeak',
      hintKey: 'accountJs.strengthTooShortHint',
      hintVars: { len },
    };
  }

  if (len >= 10 && classes >= 3 && (hasDigit || hasSymbol)) {
    return {
      level: 'strong',
      meetsMin: true,
      labelKey: 'accountJs.strengthStrong',
      hintKey: 'accountJs.strengthStrongHint',
    };
  }

  if (classes >= 3 || (len >= 10 && classes >= 2)) {
    return {
      level: 'medium',
      meetsMin: true,
      labelKey: 'accountJs.strengthMedium',
      hintKey: 'accountJs.strengthMediumHint',
    };
  }

  return {
    level: 'weak',
    meetsMin: true,
    labelKey: 'accountJs.strengthWeak',
    hintKey: 'accountJs.strengthWeakHint',
  };
}

export function bindPasswordStrengthMeter(inputId: string, meterId: string): void {
  const input = document.getElementById(inputId) as HTMLInputElement | null;
  const meter = document.getElementById(meterId);
  if (!input || !meter) return;

  const textEl = meter.querySelector<HTMLElement>('[data-strength-text]');
  const update = () => {
    const res = evaluatePasswordStrength(input.value);
    meter.dataset.level = res.level;
    if (textEl) {
      const locale = getActiveLocale();
      const label = res.labelKey ? t(locale, res.labelKey) : '';
      const hint = t(locale, res.hintKey, res.hintVars);
      textEl.textContent = label ? `${label} — ${hint}` : hint;
    }
  };

  input.addEventListener('input', update);
  onLocaleChange(update);
  update();
}

export function bindPasswordConfirmCheck(
  passwordId: string,
  confirmId: string,
  hintId: string
): () => boolean {
  const passInput = document.getElementById(passwordId) as HTMLInputElement | null;
  const confirmInput = document.getElementById(confirmId) as HTMLInputElement | null;
  const hintEl = document.getElementById(hintId);
  let shownOnce = false;

  const validate = (forceShow = false): boolean => {
    if (!passInput || !confirmInput) return true;
    const p1 = passInput.value;
    const p2 = confirmInput.value;

    if (!p2 && !forceShow) {
      if (hintEl) {
        hintEl.classList.add('is-hidden');
        hintEl.textContent = '';
      }
      return false;
    }

    shownOnce = true;
    const matches = p1.length > 0 && p1 === p2;
    if (hintEl) {
      const locale = getActiveLocale();
      hintEl.classList.remove('is-hidden');
      hintEl.dataset.tone = matches ? 'ok' : 'error';
      if (!p2) {
        hintEl.textContent = t(locale, 'accountJs.confirmPrompt');
      } else if (matches) {
        hintEl.textContent = t(locale, 'accountJs.confirmMatch');
      } else {
        hintEl.textContent = t(locale, 'accountJs.confirmMismatch');
      }
    }
    return matches;
  };

  passInput?.addEventListener('input', () => validate(false));
  confirmInput?.addEventListener('input', () => validate(false));
  onLocaleChange(() => {
    if (shownOnce || confirmInput?.value) {
      validate(shownOnce);
    }
  });
  return () => validate(true);
}

export function initPasswordToggles(): void {
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-password-toggle]');
  buttons.forEach((btn) => {
    const targetId = btn.dataset.passwordToggle;
    if (!targetId) return;
    const input = document.getElementById(targetId) as HTMLInputElement | null;
    if (!input) return;

    const syncLabel = (visible: boolean) => {
      btn.setAttribute('aria-pressed', String(visible));
      btn.dataset.visible = visible ? 'true' : 'false';
      const key = visible ? 'accountJs.hidePassword' : 'accountJs.showPassword';
      const label = t(getActiveLocale(), key);
      btn.setAttribute('aria-label', label);
      btn.title = label;
    };

    syncLabel(false);
    btn.addEventListener('click', () => {
      const nextVisible = input.type === 'password';
      input.type = nextVisible ? 'text' : 'password';
      syncLabel(nextVisible);
    });
    onLocaleChange(() => syncLabel(input.type !== 'password'));
  });
}
