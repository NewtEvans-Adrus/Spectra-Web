import {
  LANG_STORAGE_KEY,
  getActiveLocale,
  getLanguageInfo,
  normalizeWebLocale,
  t,
  tList,
  type ActiveWebLocale,
  type TranslationVars,
} from './index';

export const LANG_CHANGE_EVENT = 'spectra:langchange';

function parseVars(raw: string | null): TranslationVars | undefined {
  if (!raw) return undefined;
  try {
    return JSON.parse(raw) as TranslationVars;
  } catch {
    return undefined;
  }
}

export function applyDomTranslations(rawLocale: string | ActiveWebLocale, persist = true): ActiveWebLocale {
  const locale = normalizeWebLocale(rawLocale);
  const info = getLanguageInfo(locale);
  const root = document.documentElement;

  root.dataset.lang = locale;
  root.lang = info.bcp47;
  root.dir = info.dir ?? 'ltr';

  if (persist) {
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, locale);
    } catch {
      // Ignore storage quota or privacy-mode errors
    }
  }

  document.querySelectorAll<HTMLElement>('[data-i18n-key]').forEach((el) => {
    const key = el.dataset.i18nKey;
    if (!key) return;
    el.textContent = t(locale, key, parseVars(el.getAttribute('data-i18n-vars')));
  });

  document.querySelectorAll<HTMLElement>('[data-i18n-html]').forEach((el) => {
    const key = el.dataset.i18nHtml;
    if (!key) return;
    el.innerHTML = t(locale, key, parseVars(el.getAttribute('data-i18n-vars')));
  });

  document.querySelectorAll<HTMLElement>('[data-i18n-placeholder]').forEach((el) => {
    const key = el.dataset.i18nPlaceholder;
    if (!key) return;
    if ('placeholder' in el) {
      (el as HTMLInputElement | HTMLTextAreaElement).placeholder = t(
        locale,
        key,
        parseVars(el.getAttribute('data-i18n-vars'))
      );
    }
  });

  document.querySelectorAll<HTMLElement>('[data-i18n-aria]').forEach((el) => {
    const key = el.dataset.i18nAria;
    if (!key) return;
    el.setAttribute('aria-label', t(locale, key, parseVars(el.getAttribute('data-i18n-vars'))));
  });

  document.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach((el) => {
    const key = el.dataset.i18nTitle;
    if (!key) return;
    el.setAttribute('title', t(locale, key, parseVars(el.getAttribute('data-i18n-vars'))));
  });

  document.querySelectorAll<HTMLElement>('[data-i18n-list]').forEach((el) => {
    const key = el.dataset.i18nList;
    if (!key) return;
    const itemTag = el.dataset.i18nListTag === 'span' ? 'span' : 'li';
    const itemClass = el.dataset.i18nListClass || '';
    const items = tList(locale, key);
    const nodes = items.map((text) => {
      const node = document.createElement(itemTag);
      if (itemClass) node.className = itemClass;
      node.textContent = text;
      return node;
    });
    el.replaceChildren(...nodes);
  });

  const titleMeta = document.getElementById('spectra-page-title-meta');
  if (titleMeta) {
    const titleKey = titleMeta.dataset.titleKey;
    const brandName = titleMeta.dataset.brandName || 'SpectraLabGames';
    const titleVars = parseVars(titleMeta.getAttribute('data-title-vars'));
    const literalTitle = titleMeta.dataset.titleLiteral;
    const resolvedTitle = titleKey ? t(locale, titleKey, titleVars) : literalTitle;
    if (resolvedTitle) {
      document.title = `${resolvedTitle} — ${brandName}`;
    }

    const descKey = titleMeta.dataset.descKey;
    if (descKey) {
      const descVars = parseVars(titleMeta.getAttribute('data-desc-vars'));
      const descMeta = document.querySelector('meta[name="description"]');
      if (descMeta) {
        descMeta.setAttribute('content', t(locale, descKey, descVars));
      }
    }
  }

  const currentCodeEl = document.getElementById('site-lang-current-code');
  const currentNameEl = document.getElementById('site-lang-current-name');
  if (currentCodeEl) currentCodeEl.textContent = info.shortCode;
  if (currentNameEl) currentNameEl.textContent = info.nativeName;

  document.querySelectorAll<HTMLElement>('[data-set-lang]').forEach((btn) => {
    const isMatch = btn.getAttribute('data-set-lang') === locale;
    btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
    btn.classList.toggle('is-active', isMatch);
  });

  root.classList.remove('i18n-pending');
  window.dispatchEvent(new CustomEvent(LANG_CHANGE_EVENT, { detail: { locale } }));
  return locale;
}

export function setActiveLocale(locale: ActiveWebLocale | string): ActiveWebLocale {
  return applyDomTranslations(locale, true);
}

export function onLocaleChange(handler: (locale: ActiveWebLocale) => void): () => void {
  const listener = (event: Event) => {
    const detail = (event as CustomEvent<{ locale?: ActiveWebLocale }>).detail;
    handler(detail?.locale ?? getActiveLocale());
  };
  window.addEventListener(LANG_CHANGE_EVENT, listener);
  return () => window.removeEventListener(LANG_CHANGE_EVENT, listener);
}

export function initLanguagePicker(): void {
  const initial = getActiveLocale();
  applyDomTranslations(initial, false);

  const root = document.getElementById('site-lang-picker');
  const toggleBtn = document.getElementById('site-lang-toggle');
  const menuEl = document.getElementById('site-lang-menu');
  if (!root || !toggleBtn || !menuEl) return;

  const setMenuOpen = (open: boolean) => {
    toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuEl.hidden = !open;
    root.classList.toggle('is-open', open);
  };

  toggleBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    const isOpen = toggleBtn.getAttribute('aria-expanded') === 'true';
    setMenuOpen(!isOpen);
  });

  menuEl.querySelectorAll<HTMLElement>('[data-set-lang]').forEach((option) => {
    option.addEventListener('click', () => {
      const target = option.getAttribute('data-set-lang');
      if (target) {
        setActiveLocale(target);
      }
      setMenuOpen(false);
      toggleBtn.focus();
    });
  });

  document.addEventListener('click', (event) => {
    if (!root.contains(event.target as Node)) {
      setMenuOpen(false);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggleBtn.getAttribute('aria-expanded') === 'true') {
      setMenuOpen(false);
      toggleBtn.focus();
    }
  });
}
