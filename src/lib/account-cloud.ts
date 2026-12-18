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
import { clearMessage, setButtonLoading, showMessage } from './account-ui';

interface CloudAppMeta {
  gameId: string;
  title: string;
  descRu: string;
  descEn: string;
}

const CLOUD_APPS: CloudAppMeta[] = [
  {
    gameId: 'voxelevolution',
    title: 'VoxelEvolution',
    descRu: 'Графика, управление, аудио и параметры игры',
    descEn: 'Graphics, controls, audio, and game preferences',
  },
  {
    gameId: 'spectrahub',
    title: 'SpectraHub',
    descRu: 'Язык, пути установки и настройки лаунчера',
    descEn: 'Language, install paths, and launcher preferences',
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

function isEnglishActive(): boolean {
  return (
    document.documentElement.dataset.lang === 'en' ||
    document.documentElement.lang.toLowerCase().startsWith('en')
  );
}

function makeI18nSpans(ruText: string, enText: string): DocumentFragment {
  const frag = document.createDocumentFragment();
  const ru = document.createElement('span');
  ru.setAttribute('data-i18n', 'ru');
  ru.textContent = ruText;
  const en = document.createElement('span');
  en.setAttribute('data-i18n', 'en');
  en.textContent = enText;
  frag.append(ru, en);
  return frag;
}

function suggestUsername(session: SessionData): string {
  const source = session.user.name || session.user.email.split('@')[0] || 'player';
  const cleaned = source.replace(/[^A-Za-z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_+|_+$/g, '');
  if (cleaned.length >= 3) return cleaned.slice(0, 24);
  const suffix = session.user.id.replace(/[^A-Za-z0-9]/g, '').slice(0, 6) || '001';
  return `player_${suffix}`.slice(0, 24);
}

function formatDatePair(iso: string): { ru: string; en: string } {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return { ru: iso, en: iso };
  const opts: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  };
  return {
    ru: new Intl.DateTimeFormat('ru-RU', opts).format(date),
    en: new Intl.DateTimeFormat('en-US', opts).format(date),
  };
}

function formatJsonSize(settingsJson: Record<string, unknown>): { ru: string; en: string } {
  const bytes = new TextEncoder().encode(JSON.stringify(settingsJson)).length;
  if (bytes < 1024) return { ru: `${bytes} Б`, en: `${bytes} B` };
  const kb = (bytes / 1024).toFixed(1);
  return { ru: `${kb} КБ`, en: `${kb} KB` };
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
  let loadSeq = 0;

  function setStatusBadge(
    el: HTMLElement | null,
    state: 'connected' | 'pending' | 'error',
    ruText: string,
    enText: string
  ) {
    if (!el) return;
    el.dataset.state = state;
    el.replaceChildren(makeI18nSpans(ruText, enText));
  }

  function renderProfileMeta(profile: SpectraProfile | null) {
    if (!profileMetaEl) return;
    if (!profile) {
      profileMetaEl.replaceChildren(
        makeI18nSpans(
          'Профиль ещё не сохранён в облаке. Заполните поля и нажмите «Сохранить профиль».',
          'Cloud profile is not saved yet. Fill in the fields and click "Save profile".'
        )
      );
      return;
    }
    const updated = formatDatePair(profile.updated_at);
    profileMetaEl.replaceChildren(
      makeI18nSpans(
        `Роль: ${profile.role} · Обновлён: ${updated.ru}`,
        `Role: ${profile.role} · Updated: ${updated.en}`
      )
    );
  }

  function renderSettingsList(records: SpectraCloudSettings[] | null, apiError?: string) {
    if (!cloudListEl) return;
    cloudListEl.replaceChildren();

    if (!config.isApiConfigured) {
      setStatusBadge(cloudStatusBadge, 'pending', 'Не подключено', 'Not configured');
      const note = document.createElement('p');
      note.className = 'muted';
      note.style.margin = '0';
      note.appendChild(
        makeI18nSpans(
          'Переменная PUBLIC_NEON_API_URL не задана — облачная синхронизация настроек отключена.',
          'PUBLIC_NEON_API_URL is not configured — cloud settings sync is disabled.'
        )
      );
      cloudListEl.appendChild(note);
      return;
    }

    if (apiError) {
      setStatusBadge(cloudStatusBadge, 'error', 'Ошибка API', 'API Error');
      const errBox = document.createElement('p');
      errBox.className = 'muted';
      errBox.style.margin = '0';
      errBox.appendChild(
        makeI18nSpans(
          `Не удалось загрузить облачные настройки: ${apiError}`,
          `Failed to load cloud settings: ${apiError}`
        )
      );
      cloudListEl.appendChild(errBox);
      return;
    }

    setStatusBadge(cloudStatusBadge, 'connected', 'Подключено', 'Connected');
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
        record
          ? makeI18nSpans('Подключено', 'Connected')
          : makeI18nSpans('Нет данных', 'Not synced')
      );
      titleRow.appendChild(badge);
      info.appendChild(titleRow);

      const desc = document.createElement('div');
      desc.className = 'muted cloud-settings-desc';
      desc.appendChild(makeI18nSpans(app.descRu, app.descEn));
      info.appendChild(desc);

      const meta = document.createElement('div');
      meta.className = 'cloud-settings-meta';
      if (record) {
        const updated = formatDatePair(record.updated_at);
        const size = formatJsonSize(record.settings_json);
        meta.appendChild(
          makeI18nSpans(
            `Обновлено: ${updated.ru} · Размер: ${size.ru} · Схема v${record.schema_version}`,
            `Updated: ${updated.en} · Size: ${size.en} · Schema v${record.schema_version}`
          )
        );
      } else {
        meta.appendChild(
          makeI18nSpans(
            'Настройки ещё не синхронизированы',
            'Settings are not synced yet'
          )
        );
      }
      info.appendChild(meta);
      row.appendChild(info);

      if (record) {
        const actions = document.createElement('div');
        actions.className = 'cloud-settings-actions';

        const downloadBtn = document.createElement('button');
        downloadBtn.type = 'button';
        downloadBtn.className = 'btn btn-mini';
        downloadBtn.appendChild(makeI18nSpans('Скачать JSON', 'Download JSON'));
        downloadBtn.addEventListener('click', () => downloadSettingsJson(record));

        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'btn btn-mini btn-danger-ghost';
        clearBtn.appendChild(
          makeI18nSpans('Очистить облачные настройки', 'Clear cloud settings')
        );
        clearBtn.addEventListener('click', () => {
          void handleClearSettings(app, clearBtn);
        });

        actions.append(downloadBtn, clearBtn);
        row.appendChild(actions);
      }

      cloudListEl.appendChild(row);
    }
  }

  async function handleClearSettings(app: CloudAppMeta, button: HTMLButtonElement) {
    const session = getCurrentSession();
    if (!session) return;

    const confirmText = isEnglishActive()
      ? `Delete saved cloud settings for ${app.title}? This cannot be undone.`
      : `Удалить облачные настройки ${app.title}? Это действие нельзя отменить.`;
    if (!window.confirm(confirmText)) {
      return;
    }

    setButtonLoading(button, true);
    clearMessage(cloudFeedbackEl);

    const res = await deleteCloudSettings(session.user.id, app.gameId);
    setButtonLoading(button, false);

    if (!res.ok) {
      showMessage(
        cloudFeedbackEl,
        'error',
        `Не удалось очистить настройки ${app.title}: ${res.error || 'ошибка запроса.'}`,
        `Failed to clear ${app.title} settings: ${res.error || 'request error.'}`
      );
      return;
    }

    showMessage(
      cloudFeedbackEl,
      'success',
      `Облачные настройки ${app.title} очищены.`,
      `${app.title} cloud settings have been cleared.`
    );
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
      setStatusBadge(profileStatusBadge, 'pending', 'Не подключено', 'Not configured');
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
      setStatusBadge(profileStatusBadge, 'connected', 'Подключено', 'Connected');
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
      setStatusBadge(profileStatusBadge, 'error', 'Ошибка API', 'API Error');
      showMessage(
        profileFeedbackEl,
        'warning',
        `Не удалось загрузить облачный профиль: ${profileRes.error || 'проверьте подключение.'}`,
        `Could not load cloud profile: ${profileRes.error || 'check connection.'}`
      );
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
      showMessage(
        profileFeedbackEl,
        'warning',
        'Neon Data API не настроен: задайте PUBLIC_NEON_API_URL.',
        'Neon Data API is not configured: set PUBLIC_NEON_API_URL.'
      );
      return;
    }

    const username = (usernameInput?.value || '').trim();
    const displayName = (displayNameInput?.value || '').trim();
    const rawAgeMode = ageModeSelect?.value === 'adult_18_plus' ? 'adult_18_plus' : 'standard';
    const ageMode: AgeMode = rawAgeMode;

    if (!USERNAME_PATTERN.test(username)) {
      showMessage(
        profileFeedbackEl,
        'error',
        'Никнейм должен содержать от 3 до 24 символов: только латиница, цифры и «_».',
        'Username must be 3–24 characters using only Latin letters, digits, and "_".'
      );
      return;
    }

    if (!displayName) {
      showMessage(
        profileFeedbackEl,
        'error',
        'Отображаемое имя не может быть пустым.',
        'Display name cannot be empty.'
      );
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
        showMessage(
          profileFeedbackEl,
          'error',
          'Этот никнейм уже занят. Выберите другой.',
          'This username is already taken. Please choose another one.'
        );
        return;
      }
      showMessage(
        profileFeedbackEl,
        'error',
        `Не удалось сохранить профиль: ${res.error || 'ошибка запроса.'}`,
        `Failed to save profile: ${res.error || 'request error.'}`
      );
      return;
    }

    setStatusBadge(profileStatusBadge, 'connected', 'Подключено', 'Connected');
    renderProfileMeta(res.data);
    onProfileDisplayNameUpdated?.(res.data.display_name);
    showMessage(
      profileFeedbackEl,
      'success',
      'Публичный профиль успешно сохранён в облаке.',
      'Public profile saved to the cloud.'
    );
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
