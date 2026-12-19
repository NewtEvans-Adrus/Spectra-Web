import { getActiveBcp47, getActiveLocale, t, type TranslationVars } from '../i18n';
import { onLocaleChange } from '../i18n/dom';
import type { NeonConfig, SessionData } from './neon-auth';
import {
  clearDataApiTokenCache,
  deleteCloudSettings,
  getProfile,
  listCloudSettings,
  upsertProfile,
  type AgeMode,
  type SpectraCloudSettings,
  type SpectraProfile,
} from './neon-data-api';
import { clearMessage, setButtonLoading, showMessageKey } from './account-ui';

interface CloudAppMeta {
  gameId: string;
  title: string;
  descKey: string;
}

const CLOUD_APPS: CloudAppMeta[] = [
  {
    gameId: 'voxelevolution',
    title: 'VoxelEvolution',
    descKey: 'accountJs.cloudAppVoxelDesc',
  },
  {
    gameId: 'spectrahub',
    title: 'SpectraHub',
    descKey: 'accountJs.cloudAppHubDesc',
  },
];

const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,24}$/;

export interface AccountCloudController {
  onSessionChanged: (session: SessionData | null) => void;
}

interface AccountCloudOptions {
  config: NeonConfig;
  getCurrentSession: () => SessionData | null;
  onProfileDisplayNameUpdated?: (displayName: string) => void;
}

function makeLocalizedSpan(key: string, vars?: TranslationVars): HTMLSpanElement {
  const span = document.createElement('span');
  span.dataset.i18nKey = key;
  if (vars) {
    span.setAttribute('data-i18n-vars', JSON.stringify(vars));
  }
  span.textContent = t(getActiveLocale(), key, vars);
  return span;
}

function suggestUsername(session: SessionData): string {
  const source = session.user.name || session.user.email.split('@')[0] || 'player';
  const cleaned = source.replace(/[^A-Za-z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_+|_+$/g, '');
  if (cleaned.length >= 3) return cleaned.slice(0, 24);
  const suffix = session.user.id.replace(/[^A-Za-z0-9]/g, '').slice(0, 6) || '001';
  return `player_${suffix}`.slice(0, 24);
}

function formatDateLocale(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(getActiveBcp47(), {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function formatJsonSize(settingsJson: Record<string, unknown>): string {
  const locale = getActiveLocale();
  const bytes = new TextEncoder().encode(JSON.stringify(settingsJson)).length;
  if (bytes < 1024) return t(locale, 'accountJs.sizeBytes', { bytes });
  const kb = (bytes / 1024).toFixed(1);
  return t(locale, 'accountJs.sizeKb', { kb });
}

function downloadSettingsJson(record: SpectraCloudSettings): void {
  const content = JSON.stringify(record.settings_json, null, 2);
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${record.game_id}-cloud-settings.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function initAccountCloud(options: AccountCloudOptions): AccountCloudController {
  const { config, getCurrentSession, onProfileDisplayNameUpdated } = options;

  const profileForm = document.getElementById('form-cloud-profile') as HTMLFormElement | null;
  const usernameInput = document.getElementById('cloud-profile-username') as HTMLInputElement | null;
  const displayNameInput = document.getElementById('cloud-profile-display-name') as HTMLInputElement | null;
  const ageModeSelect = document.getElementById('cloud-profile-age-mode') as HTMLSelectElement | null;
  const profileSubmitBtn = document.getElementById('btn-save-cloud-profile') as HTMLButtonElement | null;
  const profileStatusBadge = document.getElementById('cloud-profile-status-badge');
  const profileMetaEl = document.getElementById('cloud-profile-meta');
  const profileFeedbackEl = document.getElementById('cloud-profile-feedback');

  const cloudStatusBadge = document.getElementById('cloud-settings-status-badge');
  const cloudListEl = document.getElementById('cloud-settings-list');
  const cloudRefreshBtn = document.getElementById('btn-refresh-cloud-settings') as HTMLButtonElement | null;
  const cloudFeedbackEl = document.getElementById('cloud-settings-feedback');

  let cachedSettings = new Map<string, SpectraCloudSettings>();
  let lastRenderedRecords: SpectraCloudSettings[] | null = null;
  let lastRenderedApiError: string | undefined;
  let lastProfile: SpectraProfile | null | undefined;
  let loadSeq = 0;

  function setStatusBadge(
    el: HTMLElement | null,
    state: 'connected' | 'pending' | 'error',
    key: string
  ) {
    if (!el) return;
    el.dataset.state = state;
    el.replaceChildren(makeLocalizedSpan(key));
  }

  function renderProfileMeta(profile: SpectraProfile | null) {
    lastProfile = profile;
    if (!profileMetaEl) return;
    if (!profile) {
      profileMetaEl.replaceChildren(makeLocalizedSpan('accountJs.cloudProfileNotSaved'));
      return;
    }
    const updated = formatDateLocale(profile.updated_at);
    profileMetaEl.replaceChildren(
      makeLocalizedSpan('accountJs.cloudProfileMeta', { role: profile.role, updated })
    );
  }

  function renderSettingsList(records: SpectraCloudSettings[] | null, apiError?: string) {
    lastRenderedRecords = records;
    lastRenderedApiError = apiError;
    if (!cloudListEl) return;
    cloudListEl.replaceChildren();

    if (!config.isApiConfigured) {
      setStatusBadge(cloudStatusBadge, 'pending', 'account.notConfigured');
      const note = document.createElement('p');
      note.className = 'muted';
      note.style.margin = '0';
      note.appendChild(makeLocalizedSpan('account.apiDisabledNote'));
      cloudListEl.appendChild(note);
      return;
    }

    if (apiError) {
      setStatusBadge(cloudStatusBadge, 'error', 'accountJs.apiError');
      const errBox = document.createElement('p');
      errBox.className = 'muted';
      errBox.style.margin = '0';
      errBox.appendChild(
        makeLocalizedSpan('accountJs.cloudLoadSettingsFailed', { error: apiError })
      );
      cloudListEl.appendChild(errBox);
      return;
    }

    setStatusBadge(cloudStatusBadge, 'connected', 'account.connected');
    cachedSettings = new Map((records ?? []).map((item) => [item.game_id.toLowerCase(), item]));

    for (const app of CLOUD_APPS) {
      const record = cachedSettings.get(app.gameId);
      const row = document.createElement('div');
      row.className = 'cloud-status-item cloud-settings-row';

      const info = document.createElement('div');
      info.className = 'cloud-settings-info';

      const titleRow = document.createElement('div');
      titleRow.className = 'cloud-settings-title-row';

      const strong = document.createElement('strong');
      strong.textContent = app.title;
      titleRow.appendChild(strong);

      const badge = document.createElement('span');
      badge.className = 'badge cloud-item-badge';
      badge.dataset.synced = record ? 'true' : 'false';
      badge.appendChild(
        makeLocalizedSpan(record ? 'accountJs.cloudItemConnected' : 'accountJs.cloudItemNotSynced')
      );
      titleRow.appendChild(badge);
      info.appendChild(titleRow);

      const desc = document.createElement('div');
      desc.className = 'muted cloud-settings-desc';
      desc.appendChild(makeLocalizedSpan(app.descKey));
      info.appendChild(desc);

      const meta = document.createElement('div');
      meta.className = 'cloud-settings-meta';
      if (record) {
        const updated = formatDateLocale(record.updated_at);
        const size = formatJsonSize(record.settings_json);
        meta.appendChild(
          makeLocalizedSpan('accountJs.cloudItemUpdated', {
            updated,
            size,
            schema: record.schema_version,
          })
        );
      } else {
        meta.appendChild(makeLocalizedSpan('accountJs.cloudNotSyncedYet'));
      }
      info.appendChild(meta);
      row.appendChild(info);

      if (record) {
        const actions = document.createElement('div');
        actions.className = 'cloud-settings-actions';

        const downloadBtn = document.createElement('button');
        downloadBtn.type = 'button';
        downloadBtn.className = 'btn btn-mini';
        downloadBtn.appendChild(makeLocalizedSpan('accountJs.cloudDownloadJson'));
        downloadBtn.addEventListener('click', () => downloadSettingsJson(record));

        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'btn btn-mini btn-danger-ghost';
        clearBtn.appendChild(makeLocalizedSpan('accountJs.cloudClearBtn'));
        clearBtn.addEventListener('click', () => {
          void handleClearSettings(app, clearBtn);
        });

        actions.append(downloadBtn, clearBtn);
        row.appendChild(actions);
      }

      cloudListEl.appendChild(row);
    }
  }

  onLocaleChange(() => {
    if (lastProfile !== undefined) {
      renderProfileMeta(lastProfile);
    }
    if (lastRenderedRecords !== null || lastRenderedApiError !== undefined) {
      renderSettingsList(lastRenderedRecords, lastRenderedApiError);
    }
  });

  async function handleClearSettings(app: CloudAppMeta, button: HTMLButtonElement) {
    const session = getCurrentSession();
    if (!session) return;

    const confirmText = t(getActiveLocale(), 'accountJs.cloudClearConfirm', {
      appTitle: app.title,
    });
    if (!window.confirm(confirmText)) {
      return;
    }

    setButtonLoading(button, true);
    clearMessage(cloudFeedbackEl);

    const res = await deleteCloudSettings(session.user.id, app.gameId);
    setButtonLoading(button, false);

    if (!res.ok) {
      showMessageKey(cloudFeedbackEl, 'error', 'accountJs.cloudClearFailed', {
        appTitle: app.title,
        error: res.error || 'request error',
      });
      return;
    }

    showMessageKey(cloudFeedbackEl, 'success', 'accountJs.cloudClearSuccess', {
      appTitle: app.title,
    });
    await loadCloudSettingsOnly(session);
  }

  async function loadCloudSettingsOnly(session: SessionData) {
    if (!config.isApiConfigured) {
      renderSettingsList(null);
      return;
    }
    const seq = ++loadSeq;
    const res = await listCloudSettings(session.user.id);
    if (seq !== loadSeq) return;
    if (!res.ok) {
      renderSettingsList(null, res.error || 'Data API error');
      return;
    }
    renderSettingsList(res.data ?? []);
  }

  async function loadAllCloudData(session: SessionData) {
    clearMessage(profileFeedbackEl);
    clearMessage(cloudFeedbackEl);

    if (!config.isApiConfigured) {
      setStatusBadge(profileStatusBadge, 'pending', 'account.notConfigured');
      renderProfileMeta(null);
      renderSettingsList(null);
      return;
    }

    const seq = ++loadSeq;
    const [profileRes, settingsRes] = await Promise.all([
      getProfile(session.user.id),
      listCloudSettings(session.user.id),
    ]);
    if (seq !== loadSeq) return;

    if (profileRes.ok) {
      const profile = profileRes.data;
      setStatusBadge(profileStatusBadge, 'connected', 'account.connected');
      if (profile) {
        if (usernameInput) usernameInput.value = profile.username;
        if (displayNameInput) displayNameInput.value = profile.display_name;
        if (ageModeSelect) ageModeSelect.value = profile.age_mode;
        onProfileDisplayNameUpdated?.(profile.display_name);
      } else {
        if (usernameInput) usernameInput.value = suggestUsername(session);
        if (displayNameInput) {
          displayNameInput.value = session.user.name || session.user.email.split('@')[0] || '';
        }
        if (ageModeSelect) ageModeSelect.value = 'standard';
      }
      renderProfileMeta(profile);
    } else {
      setStatusBadge(profileStatusBadge, 'error', 'accountJs.apiError');
      showMessageKey(profileFeedbackEl, 'warning', 'accountJs.cloudLoadProfileFailed', {
        error: profileRes.error || 'check connection',
      });
    }

    if (settingsRes.ok) {
      renderSettingsList(settingsRes.data ?? []);
    } else {
      renderSettingsList(null, settingsRes.error || 'Data API error');
    }
  }

  profileForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const session = getCurrentSession();
    if (!session) return;

    if (!config.isApiConfigured) {
      showMessageKey(profileFeedbackEl, 'warning', 'accountJs.cloudApiNotConfigured');
      return;
    }

    const username = (usernameInput?.value || '').trim();
    const displayName = (displayNameInput?.value || '').trim();
    const rawAgeMode = ageModeSelect?.value === 'adult_18_plus' ? 'adult_18_plus' : 'standard';
    const ageMode: AgeMode = rawAgeMode;

    if (!USERNAME_PATTERN.test(username)) {
      showMessageKey(profileFeedbackEl, 'error', 'accountJs.cloudInvalidUsername');
      return;
    }

    if (!displayName) {
      showMessageKey(profileFeedbackEl, 'error', 'accountJs.cloudEmptyDisplayName');
      return;
    }

    setButtonLoading(profileSubmitBtn, true);
    clearMessage(profileFeedbackEl);

    const res = await upsertProfile({
      user_id: session.user.id,
      username,
      display_name: displayName,
      age_mode: ageMode,
    });

    setButtonLoading(profileSubmitBtn, false);

    if (!res.ok || !res.data) {
      if (res.pgCode === '23505') {
        showMessageKey(profileFeedbackEl, 'error', 'accountJs.cloudUsernameTaken');
        return;
      }
      showMessageKey(profileFeedbackEl, 'error', 'accountJs.cloudProfileSaveFailed', {
        error: res.error || 'request error',
      });
      return;
    }

    setStatusBadge(profileStatusBadge, 'connected', 'account.connected');
    renderProfileMeta(res.data);
    onProfileDisplayNameUpdated?.(res.data.display_name);
    showMessageKey(profileFeedbackEl, 'success', 'accountJs.cloudProfileSaved');
  });

  cloudRefreshBtn?.addEventListener('click', async () => {
    const session = getCurrentSession();
    if (!session) return;
    setButtonLoading(cloudRefreshBtn, true);
    clearMessage(cloudFeedbackEl);
    await loadCloudSettingsOnly(session);
    setButtonLoading(cloudRefreshBtn, false);
  });

  return {
    onSessionChanged(session: SessionData | null) {
      if (!session) {
        loadSeq += 1;
        lastProfile = undefined;
        lastRenderedRecords = null;
        lastRenderedApiError = undefined;
        clearDataApiTokenCache();
        cachedSettings.clear();
        clearMessage(profileFeedbackEl);
        clearMessage(cloudFeedbackEl);
        return;
      }
      void loadAllCloudData(session);
    },
  };
}
