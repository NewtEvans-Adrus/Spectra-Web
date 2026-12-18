# Spectra-Web — Правила репозитория

Официальный статический портал инди-платформы **Spectra** и центр распространения статического API `/api/v1/*` для флагманской игры **VoxelEvolution** и единого лаунчера **SpectraHub**.

## 1. Технологический стек
- **Фреймворк**: Astro (`output: 'static'`, `trailingSlash: 'ignore'`) + TypeScript (`strict`).
- **Стили**: чистый модульный CSS (`src/styles/`), без тяжёлых UI-фреймворков и клиентских бандлов.
- **Сборка и генерация API**: Node.js (ESM `.mjs` скрипты в `scripts/`).
- **Хостинг (Фаза 1)**: GitHub Pages (`https://newtevans-adrus.github.io/Spectra-Web`) с автодеплоем через GitHub Actions (`.github/workflows/deploy.yml`).

## 2. Инженерная дисциплина
- **Лимит размера файла**: каждый исходный файл (`.ts`, `.mjs`, `.astro`, `.css`) строго `<= 500` строк. Проверяется командой `npm run check:limits`.
- **Кодировка**: строго `UTF-8 без BOM`, переводы строк `LF`.
- **Чистота корня**: в корне репозитория только конфиги проекта (`package.json`, `tsconfig.json`, `astro.config.mjs`, `site.config.json`, `.gitignore`), документация (`GEMINI.md`, `Roadmap.md`) и верхнеуровневые папки (`content/`, `scripts/`, `src/`, `public/`, `Docs/`, `Devlog/`, `.github/`).
- **Безопасность**: никаких секретов, токенов, паролей или приватных ключей в Git. Любые локальные переменные — только в `.env*` (исключён через `.gitignore`).

## 3. Единый источник правды (`content/`) и контракт `/api/v1/*`
- Все данные о релизах игры, лаунчера, рантаймах и чейнджлогах хранятся **только** в папке `content/`.
- Папка `public/api/` является **генерируемым артефактом** (исключена из Git в `.gitignore`) и пересобирается скриптом `scripts/generate-api.mjs` перед `dev` и `build`.
- Базовые домены, пути и репозитории релизов задаются в единственном файле `site.config.json`:
  - `gameReleasesRepo`: `NewtEvans-Adrus/VoxelEvolution-Releases` (`game-manifest.json`);
  - `launcherReleasesRepo`: `NewtEvans-Adrus/SpectraHub-Releases` (`launcher-manifest.json` и `runtimes.json`).
- Спецификация JSON-контракта для **SpectraHub** зафиксирована в [Docs/API_CONTRACT.md](Docs/API_CONTRACT.md). Любые несовместимые изменения требуют повышения мажорной версии (`/api/v2/*`).

## 4. Команды сборки и проверки
```bash
npm install              # Установка зависимостей
npm run generate:api     # Генерация public/api/v1/* из content/
npm run dev              # Генерация API + локальный dev-сервер Astro
npm run build            # Генерация API + astro check + astro build + verify:api
npm run verify:api       # Проверка валидности сгенерированного API в dist/api/v1/*
npm run check:limits     # Проверка лимита <= 500 строк и отсутствия UTF-8 BOM
npm run preview          # Локальный предпросмотр собранного dist/
```
