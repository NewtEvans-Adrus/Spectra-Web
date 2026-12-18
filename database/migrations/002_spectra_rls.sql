-- ============================================================================
-- Spectra-Web · Миграция 002: Row Level Security (RLS) для Neon Data API
-- СУБД: Neon PostgreSQL (PostgreSQL 16+) + Neon Auth (auth.user_id())
--
-- Инструкция:
--   Скопируйте весь этот файл целиком и выполните в Neon SQL Editor.
--   Скрипт полностью идемпотентен (DROP POLICY IF EXISTS + CREATE POLICY),
--   поэтому его безопасно запускать повторно.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Включение Row Level Security на всех 4 таблицах схемы Spectra
-- ----------------------------------------------------------------------------
ALTER TABLE spectra_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE spectra_cloud_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE spectra_cloud_blueprints ENABLE ROW LEVEL SECURITY;
ALTER TABLE spectra_cloud_avatars ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 2. Права ролей Neon Data API (anonymous полностью закрыт; blueprints/avatars закрыты)
-- ----------------------------------------------------------------------------
REVOKE ALL ON TABLE
    spectra_profiles,
    spectra_cloud_settings,
    spectra_cloud_blueprints,
    spectra_cloud_avatars
FROM anonymous;

REVOKE ALL ON TABLE
    spectra_cloud_blueprints,
    spectra_cloud_avatars
FROM authenticated;

GRANT USAGE ON SCHEMA public TO authenticated;

GRANT SELECT, INSERT, UPDATE
    ON TABLE spectra_profiles
    TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
    ON TABLE spectra_cloud_settings
    TO authenticated;

-- ----------------------------------------------------------------------------
-- 3. Политики RLS для spectra_profiles (только собственный профиль)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS spectra_profiles_select_own ON spectra_profiles;
CREATE POLICY spectra_profiles_select_own
    ON spectra_profiles
    FOR SELECT
    TO authenticated
    USING (user_id = auth.user_id());

DROP POLICY IF EXISTS spectra_profiles_insert_own ON spectra_profiles;
CREATE POLICY spectra_profiles_insert_own
    ON spectra_profiles
    FOR INSERT
    TO authenticated
    WITH CHECK (user_id = auth.user_id());

DROP POLICY IF EXISTS spectra_profiles_update_own ON spectra_profiles;
CREATE POLICY spectra_profiles_update_own
    ON spectra_profiles
    FOR UPDATE
    TO authenticated
    USING (user_id = auth.user_id())
    WITH CHECK (user_id = auth.user_id());

-- ----------------------------------------------------------------------------
-- 4. Политики RLS для spectra_cloud_settings (только собственные настройки)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS spectra_cloud_settings_select_own ON spectra_cloud_settings;
CREATE POLICY spectra_cloud_settings_select_own
    ON spectra_cloud_settings
    FOR SELECT
    TO authenticated
    USING (user_id = auth.user_id());

DROP POLICY IF EXISTS spectra_cloud_settings_insert_own ON spectra_cloud_settings;
CREATE POLICY spectra_cloud_settings_insert_own
    ON spectra_cloud_settings
    FOR INSERT
    TO authenticated
    WITH CHECK (user_id = auth.user_id());

DROP POLICY IF EXISTS spectra_cloud_settings_update_own ON spectra_cloud_settings;
CREATE POLICY spectra_cloud_settings_update_own
    ON spectra_cloud_settings
    FOR UPDATE
    TO authenticated
    USING (user_id = auth.user_id())
    WITH CHECK (user_id = auth.user_id());

DROP POLICY IF EXISTS spectra_cloud_settings_delete_own ON spectra_cloud_settings;
CREATE POLICY spectra_cloud_settings_delete_own
    ON spectra_cloud_settings
    FOR DELETE
    TO authenticated
    USING (user_id = auth.user_id());

-- Примечание: таблицы spectra_cloud_blueprints и spectra_cloud_avatars
-- намеренно остаются без политик и без прав для anonymous/authenticated
-- (доступ через Data API полностью закрыт до реализации фазы хранения файлов).

COMMIT;
