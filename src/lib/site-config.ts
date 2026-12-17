import rawConfig from '../../site.config.json';

export interface SiteConfig {
  githubOwner: string;
  webRepo: string;
  siteOrigin: string;
  basePath: string;
  siteBaseUrl: string;
  releasesRepo: string;
  releasesDownloadBase: string;
  apiVersion: string;
  defaultLocale: 'ru' | 'en';
  supportedLocales: Array<'ru' | 'en'>;
  brand: {
    name: string;
    taglineRu: string;
    taglineEn: string;
  };
}

export const siteConfig = rawConfig as SiteConfig;

export function withBase(pathname: string): string {
  const base = (import.meta.env.BASE_URL || siteConfig.basePath || '/').replace(/\/$/, '');
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${base}${cleanPath}` || '/';
}

export function apiUrl(relativePath: string): string {
  const clean = relativePath.replace(/^\//, '');
  return withBase(`/api/${siteConfig.apiVersion}/${clean}`);
}
