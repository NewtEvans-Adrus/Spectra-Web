import { siteConfig } from './site-config';

export type IntegrationPlatformId = 'discord';

export interface IntegrationPlatformMeta {
  id: IntegrationPlatformId;
  name: string;
  labelRu: string;
  labelEn: string;
  actionRu: string;
  actionEn: string;
}

export type CommunityIntegrationsConfig = Partial<Record<IntegrationPlatformId, string>>;

export interface AccountProviderConfig {
  enabled: boolean;
}

export type AccountProvidersConfig = Partial<Record<IntegrationPlatformId, AccountProviderConfig>>;

export interface SiteIntegrationsConfig {
  community?: CommunityIntegrationsConfig;
  accountProviders?: AccountProvidersConfig;
}

export type ProjectIntegrationsConfig = Partial<Record<IntegrationPlatformId, string>>;

export interface ActiveIntegrationLink extends IntegrationPlatformMeta {
  url: string;
}

export interface EnabledAccountProvider {
  id: IntegrationPlatformId;
  name: string;
  labelRu: string;
  labelEn: string;
}

export const INTEGRATION_PLATFORMS: Record<IntegrationPlatformId, IntegrationPlatformMeta> = {
  discord: {
    id: 'discord',
    name: 'Discord',
    labelRu: 'Discord',
    labelEn: 'Discord',
    actionRu: 'Сообщество Discord',
    actionEn: 'Join Discord',
  },
};

const PLATFORM_ORDER: IntegrationPlatformId[] = ['discord'];

function normalizeExternalUrl(raw?: string): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!/^https?:\/\//i.test(trimmed)) return null;
  return trimmed;
}

function collectActiveLinks(
  record?: Partial<Record<IntegrationPlatformId, string>>
): ActiveIntegrationLink[] {
  if (!record) return [];
  const active: ActiveIntegrationLink[] = [];
  for (const id of PLATFORM_ORDER) {
    const url = normalizeExternalUrl(record[id]);
    if (url) {
      active.push({ ...INTEGRATION_PLATFORMS[id], url });
    }
  }
  return active;
}

export function getActiveCommunityLinks(
  community: CommunityIntegrationsConfig | undefined = siteConfig.integrations?.community
): ActiveIntegrationLink[] {
  return collectActiveLinks(community);
}

export function getActiveProjectIntegrations(
  integrations?: ProjectIntegrationsConfig
): ActiveIntegrationLink[] {
  return collectActiveLinks(integrations);
}

export function getEnabledAccountProviders(
  providers: AccountProvidersConfig | undefined = siteConfig.integrations?.accountProviders
): EnabledAccountProvider[] {
  if (!providers) return [];
  const enabled: EnabledAccountProvider[] = [];
  for (const id of PLATFORM_ORDER) {
    if (providers[id]?.enabled === true) {
      const meta = INTEGRATION_PLATFORMS[id];
      enabled.push({
        id: meta.id,
        name: meta.name,
        labelRu: meta.labelRu,
        labelEn: meta.labelEn,
      });
    }
  }
  return enabled;
}
