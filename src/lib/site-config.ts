import rawConfig from '../../site.config.json';
import type { SiteIntegrationsConfig } from './integrations';

export interface SiteConfig {
  githubOwner: string;
  githubOrgUrl: string;
  webRepo: string;
  webRepoUrl?: string;
  contactEmail: string;
  supportEmail?: string;
  brandName: string;
  launcherName: string;
  siteOrigin: string;
  basePath: string;
  siteBaseUrl: string;
  gameReleasesRepo: string;
  gameReleasesRepoUrl?: string;
  gameReleasesDownloadBase: string;
  launcherReleasesRepo: string;
  launcherReleasesRepoUrl?: string;
  launcherReleasesDownloadBase: string;
  apiVersion: string;
  defaultLocale: 'ru' | 'en';
  supportedLocales: Array<'ru' | 'en'>;
  brand: {
    name: string;
    launcherName: string;
    taglineRu: string;
    taglineEn: string;
  };
  integrations?: SiteIntegrationsConfig;
}

export const siteConfig = rawConfig as SiteConfig;

export function withBase(pathname: string): string {
  const base = (import.meta.env.BASE_URL || siteConfig.basePath || '/').replace(/\/+$/, '');
  const cleanPath = `/${pathname.replace(/^\/+/, '')}`;
  return `${base}${cleanPath}` || '/';
}

export function apiUrl(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, '');
  return withBase(`/api/${siteConfig.apiVersion}/${clean}`);
}
