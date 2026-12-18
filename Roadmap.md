# Spectra-Web — Roadmap

Дорожная карта развития веб-инфраструктуры инди-платформы **Spectra** (флагманская игра **VoxelEvolution**, единый лаунчер **SpectraHub**, единый профиль **Spectra Account**).

## Фаза 1 — Сайт + статический API GitHub Pages (`v0.1.0.0.0.0` — `v0.1.1.0.0.0`) `[x]`
- [x] Инициализация проекта Astro + TypeScript (`output: 'static'`, `trailingSlash: 'ignore'`).
- [x] Единый конфиг доменов и репозиториев `site.config.json`.
- [x] Документация проекта (`GEMINI.md`, `Roadmap.md`, `Docs/API_CONTRACT.md`, `Devlog/`).
- [x] Единый источник правды `content/` для релизов игры, лаунчера, рантаймов и чейнджлогов (`ru`/`en`).
- [x] Генератор и валидатор статического API `/api/v1/*` (`game-manifest.json`, `launcher-manifest.json`, `runtimes.json`, `changelogs/*`).
- [x] Статический сайт (главная, загрузки, чейнджлоги, статус API, Spectra Account) с модульным CSS.
- [x] Ребрендинг портала в **Spectra** / **SpectraHub**, разделение репозиториев релизов (`VoxelEvolution-Releases` и `SpectraHub-Releases`) и HTML-рендеринг Markdown-чейнджлогов (`v0.1.1.0.0.0`).
- [x] GitHub Actions автодеплой на GitHub Pages (`https://newtevans-adrus.github.io/Spectra-Web`).

## Фаза 2 — Spectra Account и облако на Neon `[ ]`
### Фаза 2.1 — Схема БД Neon, клиент Better Auth, `/account` и callback для SpectraHub (`v0.2.0.0.0.0`) `[x]`
- [x] Выравнивание пака ассетов `assets-data` (`VoxelEvolution-v0.4.6.1.8.0-alpha-assets-data.zip`) с `Tools/PackageRelease.ps1` и проверка `scripts/import-release.mjs`.
- [x] Идемпотентная SQL-миграция `database/migrations/001_spectra_schema.sql` для Neon PostgreSQL (`spectra_profiles`, `spectra_cloud_settings`, `spectra_cloud_blueprints`, `spectra_cloud_avatars`).
- [x] Шаблон `.env.example`, проброс `PUBLIC_NEON_AUTH_URL` / `PUBLIC_NEON_API_URL` в GitHub Actions и памятка `Docs/NEON_SETUP.md`.
- [x] Клиентский модуль `src/lib/neon-auth.ts`, рабочий интерфейс `/account` (Вход / Регистрация / Личный кабинет) и защищённая страница `/auth/launcher-callback` для входа из **SpectraHub**.

### Фаза 2.2 — Привязка живого Neon Auth URL + Neon Functions API для облачных данных `[ ]`
- [ ] Привязка живого `PUBLIC_NEON_AUTH_URL` и проверка сквозной авторизации на GitHub Pages и в **SpectraHub**.
- [ ] Реализация и подключение **Neon Functions API** (`PUBLIC_NEON_API_URL`) для чтения/записи `spectra_cloud_settings`, `spectra_cloud_blueprints` и `spectra_cloud_avatars`.
- [ ] Подключение **Neon Object Storage** для загрузки и обмена чертежами `.vestruct` и аватарами `.veavatar` (лимит 2 МБ).

## Фаза 3 — Сквозная публикация релизов и интеграция со SpectraHub `[ ]`
- [ ] Автоматический CI-пайплайн публикации релизов из `VoxelEvolution` в `VoxelEvolution-Releases` и из `SpectraHub` в `SpectraHub-Releases`.
- [ ] Автоматическое вычисление `sha256`, `sizeBytes` и PR-обновление `content/releases/*` в `Spectra-Web`.
- [ ] Подпись манифестов и проверка целостности обновлений в **SpectraHub**.
- [ ] Поддержка каналов обновлений `alpha`, `beta`, `stable` и дельта-патчей.

## Фаза 4 — Онлайн-энциклопедия из `Assets/Encyclopedia/` `[ ]`
- [ ] Импорт и сборка структурированных статей из `Assets/Encyclopedia/` игрового репозитория.
- [ ] Поиск, фильтрация по категориям (биомы, организмы, гены, материалы, механики) и мультиязычность (`ru`/`en`).
- [ ] Интерактивные карточки сущностей и перекрёстные ссылки с версиями игры.
