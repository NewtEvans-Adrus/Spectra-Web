import { be_by } from './locales/be_by';
import { de } from './locales/de';
import { en } from './locales/en';
import { en_au } from './locales/en_au';
import { en_gb } from './locales/en_gb';
import { en_in } from './locales/en_in';
import { es } from './locales/es';
import { es_mx } from './locales/es_mx';
import { fr } from './locales/fr';
import { hi_in } from './locales/hi_in';
import { it_it } from './locales/it_it';
import { ja_jp } from './locales/ja_jp';
import { ko_kr } from './locales/ko_kr';
import { ru } from './locales/ru';
import { uk } from './locales/uk';
import { zh_cn } from './locales/zh_cn';
import { zh_tw } from './locales/zh_tw';
import {
  DEFAULT_WEB_LOCALE,
  ENABLED_LANGUAGES,
  LANG_STORAGE_KEY,
  LEGACY_LANG_STORAGE_KEY,
  getContentFallbackLocale,
  getLanguageInfo,
  normalizeWebLocale,
} from './registry';
import type { ActiveWebLocale, UiDictionary } from './types';

export * from './types';
export * from './registry';

export const DICTIONARIES: Record<ActiveWebLocale, UiDictionary> = {
  ru,
  en,
  en_gb,
  en_au,
  en_in,
  es,
  es_mx,
  fr,
  zh_cn,
  zh_tw,
  de,
  it_it,
  uk,
  be_by,
  ja_jp,
  ko_kr,
  hi_in,
};

export type TranslationVars = Record<string, string | number | undefined>;

export function getDictionary(locale: ActiveWebLocale): UiDictionary {
  return DICTIONARIES[locale] ?? DICTIONARIES[DEFAULT_WEB_LOCALE];
}

export function interpolate(template: string, vars?: TranslationVars): string {
  if (!vars) return template;
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (full, key: string) => {
    const val = vars[key];
    return val === undefined ? full : String(val);
  });
}

function resolvePath(dict: UiDictionary, key: string): unknown {
  const parts = key.split('.');
  let current: unknown = dict;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return current;
}

export function t(locale: ActiveWebLocale, key: string, vars?: TranslationVars): string {
  const dict = getDictionary(locale);
  const raw = resolvePath(dict, key) ?? resolvePath(DICTIONARIES[DEFAULT_WEB_LOCALE], key);
  if (typeof raw !== 'string') {
    return key;
  }
  return interpolate(raw, vars);
}

export function tList(locale: ActiveWebLocale, key: string): string[] {
  const dict = getDictionary(locale);
  const raw = resolvePath(dict, key) ?? resolvePath(DICTIONARIES[DEFAULT_WEB_LOCALE], key);
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.filter((item): item is string => typeof item === 'string');
}

export function getActiveLocale(): ActiveWebLocale {
  if (typeof document === 'undefined') {
    return DEFAULT_WEB_LOCALE;
  }
  const fromAttr = document.documentElement.dataset.lang;
  if (fromAttr) {
    return normalizeWebLocale(fromAttr);
  }
  try {
    const stored =
      window.localStorage.getItem(LANG_STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_LANG_STORAGE_KEY);
    return normalizeWebLocale(stored);
  } catch {
    return DEFAULT_WEB_LOCALE;
  }
}

export function getActiveBcp47(): string {
  return getLanguageInfo(getActiveLocale()).bcp47;
}

export function getActiveContentFallback(): 'ru' | 'en' {
  return getContentFallbackLocale(getActiveLocale());
}

export function listEnabledLanguages() {
  return ENABLED_LANGUAGES;
}
