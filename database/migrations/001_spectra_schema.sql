-- ============================================================================
-- Spectra-Web · Миграция 001: Базовая схема Spectra Account и облачных данных
-- СУБД: Neon PostgreSQL (PostgreSQL 16+)
--
-- Инструкция:
--   Скопируйте весь этот файл целиком и выполните в Neon SQL Editor.
--   Скрипт полностью идемпотентен (CREATE TABLE IF NOT EXISTS / CREATE INDEX IF NOT EXISTS),
--   поэтому его безопасно запускать повторно.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Профили пользователей экосистемы Spectra (связаны с Neon Managed Better Auth)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS spectra_profiles (
    -- Уникальный идентификатор пользователя из Neon Managed Better Auth
    user_id TEXT PRIMARY KEY,

    -- Публичный никнейм: от 3 до 24 символов, только латиница, цифры и '_'
    username TEXT UNIQUE NOT NULL
        CHECK (username ~ '^[A-Za-z0-9_]{3,24}$'),

    -- Отображаемое имя профиля в веб-портале, SpectraHub и играх
    display_name TEXT NOT NULL
        CHECK (char_length(btrim(display_name)) > 0),

    -- Возрастной режим контента ('standard' или 'adult_18_plus')
    age_mode TEXT NOT NULL DEFAULT 'standard'
        CHECK (age_mode IN ('standard', 'adult_18_plus')),

    -- Роль пользователя в экосистеме (например: 'player', 'moderator', 'admin')
    role TEXT NOT NULL DEFAULT 'player',

    -- Метки времени создания и последнего обновления профиля (UTC)
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE spectra_profiles IS
    'Единые профили пользователей экосистемы Spectra (привязаны к user_id из Neon Better Auth).';
COMMENT ON COLUMN spectra_profiles.user_id IS
    'ID пользователя из Neon Managed Better Auth.';
COMMENT ON COLUMN spectra_profiles.username IS
    'Уникальный никнейм (3..24 символа: A-Z, a-z, 0-9, _).';
COMMENT ON COLUMN spectra_profiles.age_mode IS
    'Возрастной режим аккаунта: standard или adult_18_plus.';

-- ----------------------------------------------------------------------------
-- 2. Облачные настройки игр и лаунчера (SpectraHub, VoxelEvolution и др.)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS spectra_cloud_settings (
    -- Владелец настроек (каскадное удаление при удалении профиля)
    user_id TEXT NOT NULL
        REFERENCES spectra_profiles(user_id) ON DELETE CASCADE,

    -- Идентификатор продукта (например: 'voxelevolution' или 'spectrahub')
    game_id TEXT NOT NULL
        CHECK (char_length(btrim(game_id)) > 0),

    -- Произвольный JSON-документ пользовательских настроек
    settings_json JSONB NOT NULL,

    -- Версия схемы JSON для безопасной миграции настроек в клиенте
    schema_version INT NOT NULL DEFAULT 1
        CHECK (schema_version >= 1),

    -- Время последнего обновления настроек (UTC)
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    PRIMARY KEY (user_id, game_id)
);

COMMENT ON TABLE spectra_cloud_settings IS
    'Облачные настройки игр и лаунчера SpectraHub в формате JSONB (по одной записи на пару user_id + game_id).';

-- Индекс для быстрой выборки всех облачных настроек пользователя
CREATE INDEX IF NOT EXISTS idx_spectra_cloud_settings_user_id
    ON spectra_cloud_settings (user_id);

-- ----------------------------------------------------------------------------
-- 3. Облачные чертежи (.vestruct) в Neon Object Storage (лимит 2 МБ)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS spectra_cloud_blueprints (
    -- Уникальный идентификатор чертежа (UUID v4)
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Владелец чертежа (каскадное удаление при удалении профиля)
    user_id TEXT NOT NULL
        REFERENCES spectra_profiles(user_id) ON DELETE CASCADE,

    -- Идентификатор игры, к которой относится чертёж
    game_id TEXT NOT NULL DEFAULT 'voxelevolution',

    -- Пользовательское название чертежа
    title TEXT NOT NULL
        CHECK (char_length(btrim(title)) > 0),

    -- Уникальный ключ объекта в Neon Object Storage
    storage_key TEXT NOT NULL UNIQUE,

    -- Размер файла в байтах (строго > 0 и <= 2 МБ = 2 097 152 байт)
    size_bytes INT NOT NULL
        CHECK (size_bytes > 0 AND size_bytes <= 2097152),

    -- Контрольная сумма SHA-256 файла чертежа
    sha256 TEXT NOT NULL,

    -- Флаг публичной видимости в галерее чертежей
    is_public BOOLEAN NOT NULL DEFAULT false,

    -- Время загрузки чертежа (UTC)
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE spectra_cloud_blueprints IS
    'Метаданные облачных чертежей (.vestruct), сохранённых в Neon Object Storage (лимит 2 МБ на файл).';

-- Индекс для быстрой загрузки библиотеки чертежей конкретного пользователя
CREATE INDEX IF NOT EXISTS idx_spectra_cloud_blueprints_user_id
    ON spectra_cloud_blueprints (user_id);

-- Индекс для каталога чертежей пользователя в разрезе игры и даты создания
CREATE INDEX IF NOT EXISTS idx_spectra_cloud_blueprints_user_game_created
    ON spectra_cloud_blueprints (user_id, game_id, created_at DESC);

-- Частичный индекс для быстрой выборки публичных чертежей
CREATE INDEX IF NOT EXISTS idx_spectra_cloud_blueprints_is_public
    ON spectra_cloud_blueprints (is_public, created_at DESC)
    WHERE is_public = true;

-- ----------------------------------------------------------------------------
-- 4. Облачные аватары (.veavatar) в Neon Object Storage (лимит 2 МБ)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS spectra_cloud_avatars (
    -- Один активный облачный аватар на пользователя
    user_id TEXT PRIMARY KEY
        REFERENCES spectra_profiles(user_id) ON DELETE CASCADE,

    -- Уникальный ключ объекта аватара в Neon Object Storage
    storage_key TEXT NOT NULL UNIQUE,

    -- Размер файла аватара в байтах (строго > 0 и <= 2 МБ = 2 097 152 байт)
    size_bytes INT NOT NULL
        CHECK (size_bytes > 0 AND size_bytes <= 2097152),

    -- Контрольная сумма SHA-256 файла аватара
    sha256 TEXT NOT NULL,

    -- Время последнего обновления аватара (UTC)
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE spectra_cloud_avatars IS
    'Метаданные облачных аватаров (.veavatar) в Neon Object Storage (1 аватар на пользователя, лимит 2 МБ).';

COMMIT;
