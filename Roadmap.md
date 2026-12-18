# Spectra-Web — Roadmap

Дорожная карта развития веб-инфраструктуры инди-платформы **SpectraLabGames** (флагманская игра **VoxelEvolution**, единый лаунчер **SpectraHub**, единый профиль **Spectra Account**).

- **Актуальная версия:** `v0.3.2.0.0.0`
- **Публичный домен:** `https://spectralabgames.github.io/`

## Фаза 1 — Основа портала и статический API `[x]`
- [x] Инициализация проекта Astro + TypeScript (`output: 'static'`, `trailingSlash: 'ignore'`), мультиязычность (`ru`/`en`) и модульный CSS.
- [x] Единый источник контента `content/` для релизов игры, лаунчера, рантаймов, проектов и чейнджлогов (`ru`/`en`) и единый конфиг `site.config.json`.
- [x] Генерация и валидация статического API `/api/v1/*` (`game-manifest.json`, `launcher-manifest.json`, `runtimes.json`, `catalog.json`, `changelogs/*`).
- [x] Переезд в организацию GitHub `SpectraLabGames`, публикация на корневом домене `https://spectralabgames.github.io/` и автодеплой через GitHub Pages Actions.

## Каталог проектов `/projects` `[x]`
- [x] Масштабируемая схема проектов `content/projects/*.json` с генерацией статического эндпоинта `/api/v1/catalog.json`.
- [x] Якорные секции каталога `#games` / `#apps` / `#upcoming` и отдельные страницы проектов `/projects/[slug]`.

## Фаза 2 — Spectra Account и облачный профиль `[x]`
### Фаза 2.1 — Spectra Account (Neon Managed Better Auth) `[x]`
- [x] Идемпотентная SQL-миграция `database/migrations/001_spectra_schema.sql` для Neon PostgreSQL.
- [x] Регистрация и вход через Neon Managed Better Auth, подтверждение Email по OTP-коду (как до входа, так и в личном кабинете).
- [x] Подтверждение пароля, переключатели видимости, индикатор надёжности пароля, восстановление и смена пароля.
- [x] Управление активными сессиями, копирование User ID и защищённый `/auth/launcher-callback` для входа из **SpectraHub**.

### Публичная полировка и репозитории `[x]`
- [x] Убраны внутренние dev-блоки, плашка оффлайн-режима и технические подписи с публичных страниц (главная и `/account`).
- [x] Добавлены ссылки на публичные репозитории (`SpectraLabGames.github.io`, `VoxelEvolution-Releases`, `SpectraHub-Releases`).
- [x] Созданы двуязычный `README.md` и `LICENSE` (`All Rights Reserved`).
- [x] Ребрендинг портала в **SpectraLabGames**, удаление публичной страницы `API v1` (`/api-docs`) при сохранении эндпоинтов `/api/v1/*`, переход на модель «сначала скачай **SpectraHub**» на `/` и `/downloads`, компактная плашка «Последние обновления» на главной и отдельная страница архива `/versions`.
- [x] Визуальная полировка портала (`v0.3.2.0.0.0`): векторная `favicon.svg`, Open Graph / Twitter Card мета-теги, атмосферный двухколоночный Hero с превью-карточкой **SpectraHub**, обложки 16:9 на карточках проектов с цветовой кодировкой, адаптивное мобильное меню, 3-колоночный футер и чистые архитектурные якоря под будущие интеграции Discord / Steam / Epic Games.

### Фаза 2.2 — Облачный профиль и настройки (Neon Data API + RLS) `[x]`
- [x] Подключение Neon Data API (`PUBLIC_NEON_API_URL`) с JWT-авторизацией и идемпотентными RLS-политиками (`database/migrations/002_spectra_rls.sql`) для редактирования публичного профиля (`spectra_profiles`).
- [x] Лёгкая облачная синхронизация и управление настройками *VoxelEvolution* и *SpectraHub* (`spectra_cloud_settings`) на `/account` (просмотр статуса, обновление, экспорт JSON, очистка).
- *Отложено:* синхронизация чертежей (`.vestruct`) и аватаров (`.veavatar`) — будет рассмотрена позже, после готовности форматов в игре и оценки стратегии хранения.

## Фаза 3 — Сквозная публикация релизов `[ ]`
- [ ] Автоматизация импорта сборок (`scripts/import-release.mjs`) и публикация в `SpectraLabGames/VoxelEvolution-Releases` и `SpectraLabGames/SpectraHub-Releases`.
- [ ] Автоматическое вычисление `sha256`, `sizeBytes` и PR-обновление `content/releases/*`.
- [ ] Подпись манифестов, проверка целостности обновлений в **SpectraHub** и поддержка каналов (`alpha`, `beta`, `stable`).

## Фаза 4 — Онлайн-энциклопедия `[ ]`
- [ ] Импорт и сборка структурированных статей из `Assets/Encyclopedia/` игрового репозитория.
- [ ] Поиск, фильтрация по категориям (биомы, организмы, гены, материалы, механики) и поддержка `ru`/`en`.
- [ ] Интерактивные карточки сущностей и перекрёстные ссылки с версиями игры.
