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
 * Active web interface languages shown in the header dropdown (all 17 SpectraHub locales).
 */
export const ENABLED_LANGUAGES: readonly EnabledLanguageInfo[] = [
  {
    code: 'ru',
    shortCode: 'RU',
    nativeName: 'Русский',
    bcp47: 'ru-RU',
    dir: 'ltr',
    hubCodes: ['ru_ru'],
    contentFallback: 'ru',
  },
  {
    code: 'en',
    shortCode: 'EN-US',
    nativeName: 'English (US)',
    bcp47: 'en-US',
    dir: 'ltr',
    hubCodes: ['en_us'],
    contentFallback: 'en',
  },
  {
    code: 'en_gb',
    shortCode: 'EN-GB',
    nativeName: 'English (UK)',
    bcp47: 'en-GB',
    dir: 'ltr',
    hubCodes: ['en_gb'],
    contentFallback: 'en',
  },
  {
    code: 'en_au',
    shortCode: 'EN-AU',
    nativeName: 'English (Australia)',
    bcp47: 'en-AU',
    dir: 'ltr',
    hubCodes: ['en_au'],
    contentFallback: 'en',
  },
  {
    code: 'en_in',
    shortCode: 'EN-IN',
    nativeName: 'English (India)',
    bcp47: 'en-IN',
    dir: 'ltr',
    hubCodes: ['en_in'],
    contentFallback: 'en',
  },
  {
    code: 'es',
    shortCode: 'ES-ES',
    nativeName: 'Español (España)',
    bcp47: 'es-ES',
    dir: 'ltr',
    hubCodes: ['es_es'],
    contentFallback: 'en',
  },
  {
    code: 'es_mx',
    shortCode: 'ES-MX',
    nativeName: 'Español (México)',
    bcp47: 'es-MX',
    dir: 'ltr',
    hubCodes: ['es_mx'],
    contentFallback: 'en',
  },
  {
    code: 'fr',
    shortCode: 'FR',
    nativeName: 'Français',
    bcp47: 'fr-FR',
    dir: 'ltr',
    hubCodes: ['fr_fr'],
    contentFallback: 'en',
  },
  {
    code: 'zh_cn',
    shortCode: 'ZH-CN',
    nativeName: '简体中文',
    bcp47: 'zh-CN',
    dir: 'ltr',
    hubCodes: ['zh_cn'],
    contentFallback: 'en',
  },
  {
    code: 'zh_tw',
    shortCode: 'ZH-TW',
    nativeName: '繁體中文',
    bcp47: 'zh-TW',
    dir: 'ltr',
    hubCodes: ['zh_tw'],
    contentFallback: 'en',
  },
  {
    code: 'uk',
    shortCode: 'UK',
    nativeName: 'Українська',
    bcp47: 'uk-UA',
    dir: 'ltr',
    hubCodes: ['uk_ua'],
    contentFallback: 'en',
  },
  {
    code: 'be_by',
    shortCode: 'BE',
    nativeName: 'Беларуская',
    bcp47: 'be-BY',
    dir: 'ltr',
    hubCodes: ['be_by'],
    contentFallback: 'en',
  },
  {
    code: 'de',
    shortCode: 'DE',
    nativeName: 'Deutsch',
    bcp47: 'de-DE',
    dir: 'ltr',
    hubCodes: ['de_de'],
    contentFallback: 'en',
  },
  {
    code: 'it_it',
    shortCode: 'IT',
    nativeName: 'Italiano',
    bcp47: 'it-IT',
    dir: 'ltr',
    hubCodes: ['it_it'],
    contentFallback: 'en',
  },
  {
    code: 'ja_jp',
    shortCode: 'JA',
    nativeName: '日本語',
    bcp47: 'ja-JP',
    dir: 'ltr',
    hubCodes: ['ja_jp'],
    contentFallback: 'en',
  },
  {
    code: 'ko_kr',
    shortCode: 'KO',
    nativeName: '한국어',
    bcp47: 'ko-KR',
    dir: 'ltr',
    hubCodes: ['ko_kr'],
    contentFallback: 'en',
  },
  {
    code: 'hi_in',
    shortCode: 'HI',
    nativeName: 'हिन्दी',
    bcp47: 'hi-IN',
    dir: 'ltr',
    hubCodes: ['hi_in'],
    contentFallback: 'en',
  },
] as const;

export const ENABLED_LOCALE_CODES: readonly ActiveWebLocale[] = ENABLED_LANGUAGES.map(
  (item) => item.code
);

/**
 * Complete registry of all 17 SpectraHub ecosystem language files (Assets/Lang/*.json).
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
    mappedWebLocale: 'en_gb',
  },
  {
    hubCode: 'en_au',
    languageCode: 'en',
    nativeName: 'English',
    dialectName: 'Australian (AU)',
    category: 'world',
    status: 'enabled',
    mappedWebLocale: 'en_au',
  },
  {
    hubCode: 'en_in',
    languageCode: 'en',
    nativeName: 'English',
    dialectName: 'Indian (IN)',
    category: 'world',
    status: 'enabled',
    mappedWebLocale: 'en_in',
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
    mappedWebLocale: 'es_mx',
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
    status: 'enabled',
    mappedWebLocale: 'zh_cn',
  },
  {
    hubCode: 'zh_tw',
    languageCode: 'zh',
    nativeName: '繁體中文',
    dialectName: 'Traditional (TW)',
    category: 'world',
    status: 'enabled',
    mappedWebLocale: 'zh_tw',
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
    status: 'enabled',
    mappedWebLocale: 'be_by',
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
    status: 'enabled',
    mappedWebLocale: 'it_it',
  },
  {
    hubCode: 'ja_jp',
    languageCode: 'ja',
    nativeName: '日本語',
    category: 'national',
    status: 'enabled',
    mappedWebLocale: 'ja_jp',
  },
  {
    hubCode: 'ko_kr',
    languageCode: 'ko',
    nativeName: '한국어',
    category: 'national',
    status: 'enabled',
    mappedWebLocale: 'ko_kr',
  },
  {
    hubCode: 'hi_in',
    languageCode: 'hi',
    nativeName: 'हिन्दी',
    category: 'national',
    status: 'enabled',
    mappedWebLocale: 'hi_in',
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
  if (clean === 'en_gb') return 'en_gb';
  if (clean === 'en_au') return 'en_au';
  if (clean === 'en_in') return 'en_in';
  if (clean === 'en' || clean.startsWith('en_')) return 'en';
  if (clean === 'es_mx') return 'es_mx';
  if (clean === 'es' || clean.startsWith('es_')) return 'es';
  if (clean === 'fr' || clean.startsWith('fr_')) return 'fr';
  if (clean === 'de' || clean.startsWith('de_')) return 'de';
  if (clean === 'it' || clean.startsWith('it_')) return 'it_it';
  if (clean === 'uk' || clean.startsWith('uk_')) return 'uk';
  if (clean === 'be' || clean.startsWith('be_')) return 'be_by';
  if (clean === 'ja' || clean.startsWith('ja_')) return 'ja_jp';
  if (clean === 'ko' || clean.startsWith('ko_')) return 'ko_kr';
  if (clean === 'hi' || clean.startsWith('hi_')) return 'hi_in';
  if (clean === 'zh_tw' || clean === 'zh_hk' || clean === 'zh_mo' || clean === 'zh_hant') {
    return 'zh_tw';
  }
  if (clean === 'zh' || clean.startsWith('zh_')) return 'zh_cn';

  return DEFAULT_WEB_LOCALE;
}

export function getContentFallbackLocale(locale: ActiveWebLocale): ContentFallbackLocale {
  return getLanguageInfo(locale).contentFallback;
}
