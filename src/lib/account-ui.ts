import type { AuthResult } from './neon-auth';

export type StrengthLevel = 'empty' | 'weak' | 'medium' | 'strong';

export interface PasswordStrength {
  level: StrengthLevel;
  meetsMin: boolean;
  labelRu: string;
  labelEn: string;
  hintRu: string;
  hintEn: string;
}

export function isEn(): boolean {
  return document.documentElement.dataset.lang === 'en';
}

export function showMessage(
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

export function clearMessage(el: HTMLElement | null) {
  if (!el) return;
  el.classList.add('is-hidden');
  el.textContent = '';
}

export function setButtonLoading(btn: HTMLButtonElement | null, loading: boolean) {
  if (!btn) return;
  btn.disabled = loading;
  btn.dataset.loading = loading ? 'true' : 'false';
}

export function formatEndpointError(
  res: AuthResult<unknown>,
  fallbackRu: string,
  fallbackEn: string
): { ru: string; en: string } {
  if (res.status === 404) {
    return {
      ru: 'Функция временно недоступна на текущем сервере Neon Auth (эндпоинт вернул 404).',
      en: 'This feature is temporarily unavailable on the current Neon Auth instance (endpoint returned 404).',
    };
  }
  const detail = res.error?.trim();
  return {
    ru: detail ? `${fallbackRu}: ${detail}` : fallbackRu,
    en: detail ? `${fallbackEn}: ${detail}` : fallbackEn,
  };
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  if (!password) {
    return {
      level: 'empty',
      meetsMin: false,
      labelRu: '',
      labelEn: '',
      hintRu: 'Минимум 8 символов. Рекомендуем буквы разного регистра, цифры и символы.',
      hintEn: 'At least 8 characters. Recommended: mixed case letters, digits, and symbols.',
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
      labelRu: 'Слабый',
      labelEn: 'Weak',
      hintRu: `Нужно минимум 8 символов (сейчас ${len}).`,
      hintEn: `Minimum 8 characters required (currently ${len}).`,
    };
  }

  if (len >= 10 && classes >= 3 && (hasDigit || hasSymbol)) {
    return {
      level: 'strong',
      meetsMin: true,
      labelRu: 'Надёжный',
      labelEn: 'Strong',
      hintRu: 'Отличный пароль.',
      hintEn: 'Strong password.',
    };
  }

  if (classes >= 3 || (len >= 10 && classes >= 2)) {
    return {
      level: 'medium',
      meetsMin: true,
      labelRu: 'Средний',
      labelEn: 'Medium',
      hintRu: 'Добавьте буквы разного регистра, цифры или спецсимволы для большей надёжности.',
      hintEn: 'Add mixed case letters, digits, or symbols to make it stronger.',
    };
  }

  return {
    level: 'weak',
    meetsMin: true,
    labelRu: 'Слабый',
    labelEn: 'Weak',
    hintRu: 'Добавьте буквы разного регистра, цифры и спецсимволы.',
    hintEn: 'Mix uppercase, lowercase, digits, and symbols.',
  };
}

export function bindPasswordStrengthMeter(inputId: string, meterId: string) {
  const input = document.getElementById(inputId) as HTMLInputElement | null;
  const meter = document.getElementById(meterId);
  if (!input || !meter) return;

  const textEl = meter.querySelector<HTMLElement>('[data-strength-text]');
  const update = () => {
    const res = evaluatePasswordStrength(input.value);
    meter.dataset.level = res.level;
    if (textEl) {
      const label = isEn() ? res.labelEn : res.labelRu;
      const hint = isEn() ? res.hintEn : res.hintRu;
      textEl.textContent = label ? `${label} — ${hint}` : hint;
    }
  };

  input.addEventListener('input', update);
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

    const matches = p1.length > 0 && p1 === p2;
    if (hintEl) {
      hintEl.classList.remove('is-hidden');
      hintEl.dataset.tone = matches ? 'ok' : 'error';
      if (!p2) {
        hintEl.textContent = isEn()
          ? 'Please confirm your password.'
          : 'Повторите пароль для подтверждения.';
      } else if (matches) {
        hintEl.textContent = isEn() ? 'Passwords match.' : 'Пароли совпадают.';
      } else {
        hintEl.textContent = isEn() ? 'Passwords do not match.' : 'Пароли не совпадают.';
      }
    }
    return matches;
  };

  passInput?.addEventListener('input', () => validate(false));
  confirmInput?.addEventListener('input', () => validate(false));
  return () => validate(true);
}

export function initPasswordToggles() {
  const buttons = document.querySelectorAll<HTMLButtonElement>('[data-password-toggle]');
  buttons.forEach((btn) => {
    const targetId = btn.dataset.passwordToggle;
    if (!targetId) return;
    const input = document.getElementById(targetId) as HTMLInputElement | null;
    if (!input) return;

    const syncLabel = (visible: boolean) => {
      btn.setAttribute('aria-pressed', String(visible));
      btn.dataset.visible = visible ? 'true' : 'false';
      const label = visible
        ? isEn()
          ? 'Hide password'
          : 'Скрыть пароль'
        : isEn()
          ? 'Show password'
          : 'Показать пароль';
      btn.setAttribute('aria-label', label);
      btn.title = label;
    };

    syncLabel(false);
    btn.addEventListener('click', () => {
      const nextVisible = input.type === 'password';
      input.type = nextVisible ? 'text' : 'password';
      syncLabel(nextVisible);
    });
  });
}
