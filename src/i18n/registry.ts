import type {
  ActiveWebLocale,
  ContentFallbackLocale,
  EcosystemLanguageEntry,
  EnabledLanguageInfo,
} from './types';

export const DEFAULT_WEB_LOCALE: ActiveWebLocale = 'ru';
export const LANG_STORAGE_KEY = 'spectra_lang';
export const LEGACY_LANG_STORAGE_KEY = 've_lang';

/**
 * Active web interface languages shown in the header dropdown.
 */
export const ENABLED_LANGUAGES: readonly EnabledLanguageInfo[] = [
  {
    code: 'ru',
    shortCode: 'RU',
    nativeName: 'Русский',
    bcp47: 'ru-RU',
    hubCodes: ['ru_ru'],
    contentFallback: 'ru',
  },
  {
    code: 'en',
    shortCode: 'EN',
    nativeName: 'English',
    bcp47: 'en-US',
    hubCodes: ['en_us', 'en_gb', 'en_au', 'en_in'],
    contentFallback: 'en',
  },
  {
    code: 'es',
    shortCode: 'ES',
    nativeName: 'Español',
    bcp47: 'es-ES',
    hubCodes: ['es_es', 'es_mx'],
    contentFallback: 'en',
  },
  {
    code: 'fr',
    shortCode: 'FR',
    nativeName: 'Français',
    bcp47: 'fr-FR',
    hubCodes: ['fr_fr'],
    contentFallback: 'en',
  },
  {
    code: 'de',
    shortCode: 'DE',
    nativeName: 'Deutsch',
    bcp47: 'de-DE',
    hubCodes: ['de_de'],
    contentFallback: 'en',
  },
  {
    code: 'uk',
    shortCode: 'UK',
    nativeName: 'Українська',
    bcp47: 'uk-UA',
    hubCodes: ['uk_ua'],
    contentFallback: 'en',
  },
] as const;

export const ENABLED_LOCALE_CODES: readonly ActiveWebLocale[] = ENABLED_LANGUAGES.map(
  (item) => item.code
);

/**
 * Complete registry of all 17 SpectraHub ecosystem language files (Assets/Lang/*.json).
 * Used to track translation coverage and onboard remaining languages in batches.
 */
export const SPECTRAHUB_ECOSYSTEM_LANGUAGES: readonly EcosystemLanguageEntry[] = [
  // World languages
  {
    hubCode: 'ru_ru',
    languageCode: 'ru',
    nativeName: 'Русский',
    category: 'world',
    status: 'enabled',
    mappedWebLocale: 'ru',
  },
  {
    hubCode: 'en_us',
    languageCode: 'en',
    nativeName: 'English',
    dialectName: 'American (US)',
    category: 'world',
    status: 'enabled',
    mappedWebLocale: 'en',
  },
  {
    hubCode: 'en_gb',
    languageCode: 'en',
    nativeName: 'English',
    dialectName: 'British (UK)',
    category: 'world',
    status: 'enabled',
    mappedWebLocale: 'en',
  },
  {
    hubCode: 'en_au',
    languageCode: 'en',
    nativeName: 'English',
    dialectName: 'Australian (AU)',
    category: 'world',
    status: 'enabled',
    mappedWebLocale: 'en',
  },
  {
    hubCode: 'en_in',
    languageCode: 'en',
    nativeName: 'English',
    dialectName: 'Indian (IN)',
    category: 'world',
    status: 'enabled',
    mappedWebLocale: 'en',
  },
  {
    hubCode: 'es_es',
    languageCode: 'es',
    nativeName: 'Español',
    dialectName: 'Spain (ES)',
    category: 'world',
    status: 'enabled',
    mappedWebLocale: 'es',
  },
  {
    hubCode: 'es_mx',
    languageCode: 'es',
    nativeName: 'Español',
    dialectName: 'Mexico (MX)',
    category: 'world',
    status: 'enabled',
    mappedWebLocale: 'es',
  },
  {
    hubCode: 'fr_fr',
    languageCode: 'fr',
    nativeName: 'Français',
    category: 'world',
    status: 'enabled',
    mappedWebLocale: 'fr',
  },
  {
    hubCode: 'zh_cn',
    languageCode: 'zh',
    nativeName: '简体中文',
    dialectName: 'Simplified (CN)',
    category: 'world',
    status: 'pending',
    plannedWebLocale: 'zh-cn',
  },
  {
    hubCode: 'zh_tw',
    languageCode: 'zh',
    nativeName: '繁體中文',
    dialectName: 'Traditional (TW)',
    category: 'world',
    status: 'pending',
    plannedWebLocale: 'zh-tw',
  },
  // National & regional languages
  {
    hubCode: 'uk_ua',
    languageCode: 'uk',
    nativeName: 'Українська',
    category: 'national',
    status: 'enabled',
    mappedWebLocale: 'uk',
  },
  {
    hubCode: 'be_by',
    languageCode: 'be',
    nativeName: 'Беларуская',
    category: 'national',
    status: 'pending',
    plannedWebLocale: 'be',
  },
  {
    hubCode: 'de_de',
    languageCode: 'de',
    nativeName: 'Deutsch',
    category: 'national',
    status: 'enabled',
    mappedWebLocale: 'de',
  },
  {
    hubCode: 'it_it',
    languageCode: 'it',
    nativeName: 'Italiano',
    category: 'national',
    status: 'pending',
    plannedWebLocale: 'it',
  },
  {
    hubCode: 'ja_jp',
    languageCode: 'ja',
    nativeName: '日本語',
    category: 'national',
    status: 'pending',
    plannedWebLocale: 'ja',
  },
  {
    hubCode: 'ko_kr',
    languageCode: 'ko',
    nativeName: '한국어',
    category: 'national',
    status: 'pending',
    plannedWebLocale: 'ko',
  },
  {
    hubCode: 'hi_in',
    languageCode: 'hi',
    nativeName: 'हिन्दी',
    category: 'national',
    status: 'pending',
    plannedWebLocale: 'hi',
  },
] as const;

export const REMAINING_ECOSYSTEM_LANGUAGES: readonly EcosystemLanguageEntry[] =
  SPECTRAHUB_ECOSYSTEM_LANGUAGES.filter((entry) => entry.status === 'pending');

const LANGUAGE_MAP: Record<ActiveWebLocale, EnabledLanguageInfo> = Object.fromEntries(
  ENABLED_LANGUAGES.map((item) => [item.code, item])
) as Record<ActiveWebLocale, EnabledLanguageInfo>;

export function getLanguageInfo(locale: ActiveWebLocale): EnabledLanguageInfo {
  return LANGUAGE_MAP[locale] ?? LANGUAGE_MAP[DEFAULT_WEB_LOCALE];
}

export function normalizeWebLocale(raw?: string | null): ActiveWebLocale {
  if (!raw) return DEFAULT_WEB_LOCALE;
  const clean = raw.trim().toLowerCase().replace(/-/g, '_');
  if (!clean) return DEFAULT_WEB_LOCALE;

  if (clean === 'ru' || clean.startsWith('ru_')) return 'ru';
  if (clean === 'en' || clean.startsWith('en_')) return 'en';
  if (clean === 'es' || clean.startsWith('es_')) return 'es';
  if (clean === 'fr' || clean.startsWith('fr_')) return 'fr';
  if (clean === 'de' || clean.startsWith('de_')) return 'de';
  if (clean === 'uk' || clean.startsWith('uk_')) return 'uk';

  return DEFAULT_WEB_LOCALE;
}

export function getContentFallbackLocale(locale: ActiveWebLocale): ContentFallbackLocale {
  return getLanguageInfo(locale).contentFallback;
}
