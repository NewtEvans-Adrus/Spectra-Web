import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { ProjectIntegrationsConfig } from './integrations';
import { siteConfig } from './site-config';

export type ProjectType = 'game' | 'app';
export type ProjectStatus = 'alpha' | 'beta' | 'released' | 'planned';
export type ProjectAccent = 'emerald' | 'amber' | 'sky';

export interface ProjectLocaleContent {
  name: string;
  tagline: string;
  summary: string;
  features: string[];
  techStack: string[];
  systemRequirements: string[];
}

export interface ProjectDescriptor {
  slug: string;
  type: ProjectType;
  status: ProjectStatus;
  featured: boolean;
  order: number;
  releasesRepo: string;
  manifestPath: string;
  manifestUrl: string;
  platforms: string[];
  encyclopediaEnabled: boolean;
  coverImage?: string;
  accent?: ProjectAccent;
  integrations?: ProjectIntegrationsConfig;
  ru: ProjectLocaleContent;
  en: ProjectLocaleContent;
}

const PROJECTS_DIR = path.resolve(process.cwd(), 'content', 'projects');

export function resolveFullManifestUrl(manifestPath: string): string {
  const base = siteConfig.siteBaseUrl.replace(/\/+$/, '');
  const cleanPath = `/${manifestPath.replace(/^\/+/, '')}`;
  return `${base}${cleanPath}`;
}

export function getProjects(): ProjectDescriptor[] {
  return readdirSync(PROJECTS_DIR)
    .filter((file: string) => file.endsWith('.json'))
    .map((file: string) => {
      const raw = JSON.parse(
        readFileSync(path.join(PROJECTS_DIR, file), 'utf8')
      ) as Omit<ProjectDescriptor, 'manifestUrl'>;
      return {
        ...raw,
        manifestUrl: resolveFullManifestUrl(raw.manifestPath),
      };
    })
    .sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug, 'en'));
}

export function getProjectBySlug(slug: string): ProjectDescriptor | undefined {
  return getProjects().find((project) => project.slug === slug);
}

export function getProjectStatusLabel(status: ProjectStatus): { ru: string; en: string } {
  switch (status) {
    case 'alpha':
      return { ru: 'Альфа', en: 'Alpha' };
    case 'beta':
      return { ru: 'Бета', en: 'Beta' };
    case 'released':
      return { ru: 'Релиз', en: 'Released' };
    case 'planned':
      return { ru: 'В планах', en: 'Planned' };
  }
}

export function getProjectTypeLabel(type: ProjectType): { ru: string; en: string } {
  return type === 'game'
    ? { ru: 'Игра', en: 'Game' }
    : { ru: 'Приложение', en: 'App' };
}
