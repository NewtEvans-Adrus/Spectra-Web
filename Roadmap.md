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
- [ ] Подключение **Neon PostgreSQL** для профилей игроков, телеметрии и сохранений.
- [ ] Интеграция **Managed Better Auth** (регистрация, вход, сессии, OAuth для веб-портала и **SpectraHub**).
- [ ] Подключение **Object Storage** для аватаров, миров, пресетов и пользовательских ассетов.
- [ ] Единый профиль **Spectra Account** и синхронизация настроек между лаунчером и сайтом.

## Фаза 3 — Сквозная публикация релизов и интеграция со SpectraHub `[ ]`
- [ ] Автоматический CI-пайплайн публикации релизов из `VoxelEvolution` в `VoxelEvolution-Releases` и из `SpectraHub` в `SpectraHub-Releases`.
- [ ] Автоматическое вычисление `sha256`, `sizeBytes` и PR-обновление `content/releases/*` в `Spectra-Web`.
- [ ] Подпись манифестов и проверка целостности обновлений в **SpectraHub**.
- [ ] Поддержка каналов обновлений `alpha`, `beta`, `stable` и дельта-патчей.

## Фаза 4 — Онлайн-энциклопедия из `Assets/Encyclopedia/` `[ ]`
- [ ] Импорт и сборка структурированных статей из `Assets/Encyclopedia/` игрового репозитория.
- [ ] Поиск, фильтрация по категориям (биомы, организмы, гены, материалы, механики) и мультиязычность (`ru`/`en`).
- [ ] Интерактивные карточки сущностей и перекрёстные ссылки с версиями игры.
