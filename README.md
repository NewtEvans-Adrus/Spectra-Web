# Spectra — Official Portal & Static API (`SpectraLabGames.github.io`)

[![Live Website](https://img.shields.io/badge/Website-spectralabgames.github.io-00d4ff?style=flat-square)](https://spectralabgames.github.io/)
[![License](https://img.shields.io/badge/License-All%20Rights%20Reserved-334155?style=flat-square)](LICENSE)

> **EN** · Official web portal and static `/api/v1/*` distribution hub for the **Spectra** indie gaming ecosystem (**VoxelEvolution** & **SpectraHub**).
>
> **RU** · Официальный веб-портал и статический центр распространения API `/api/v1/*` для инди-экосистемы **Spectra** (**VoxelEvolution** и **SpectraHub**).

---

## English

### Overview

**Spectra** is an indie gaming platform and ecosystem developed by **SpectraLabGames**.
This repository hosts the static portal deployed to GitHub Pages and generates the machine-readable `/api/v1/*` JSON manifests consumed by the **SpectraHub** launcher.

- **Live Portal**: <https://spectralabgames.github.io/>
- **GitHub Organization**: <https://github.com/SpectraLabGames>
- **Contact**: <mailto:spectralabgames@gmail.com>

### Public Ecosystem Repositories

| Repository | Purpose |
| --- | --- |
| [`SpectraLabGames.github.io`](https://github.com/SpectraLabGames/SpectraLabGames.github.io) | Official Spectra web portal and static `/api/v1/*` generator |
| [`VoxelEvolution-Releases`](https://github.com/SpectraLabGames/VoxelEvolution-Releases) | Public release binaries and packages for **VoxelEvolution** |
| [`SpectraHub-Releases`](https://github.com/SpectraLabGames/SpectraHub-Releases) | Public release binaries and runtime packages for **SpectraHub** |

### Static API (`/api/v1/*`)

All API endpoints are generated deterministically from `content/` during build time (`scripts/generate-api.mjs`) and verified automatically (`scripts/verify-api.mjs`):

- `/api/v1/catalog.json` — ecosystem projects catalog (games, apps, upcoming)
- `/api/v1/game-manifest.json` — **VoxelEvolution** release manifest
- `/api/v1/launcher-manifest.json` — **SpectraHub** launcher manifest
- `/api/v1/runtimes.json` — required platform runtimes
- `/api/v1/changelogs.json` — structured release changelogs

### Local Development

Requirements: Node.js 20+ and npm.

```bash
npm install              # Install dependencies
npm run generate:api     # Generate public/api/v1/* from content/
npm run dev              # Generate API + start Astro dev server
npm run build            # Generate API + astro check + astro build + verify:api
npm run verify:api       # Validate generated dist/api/v1/* manifests
npm run check:limits     # Enforce <= 500 lines/file and UTF-8 without BOM
npm run preview          # Preview production build locally
```

---

## Русский

### Описание

**Spectra** — инди-платформа и экосистема игр от **SpectraLabGames**.
В этом репозитории размещён статический веб-портал (деплоится на GitHub Pages) и генератор статического JSON API `/api/v1/*`, который используется единым лаунчером **SpectraHub**.

- **Живой сайт**: <https://spectralabgames.github.io/>
- **Организация на GitHub**: <https://github.com/SpectraLabGames>
- **Обратная связь**: <mailto:spectralabgames@gmail.com>

### Публичные репозитории экосистемы

| Репозиторий | Назначение |
| --- | --- |
| [`SpectraLabGames.github.io`](https://github.com/SpectraLabGames/SpectraLabGames.github.io) | Официальный портал Spectra и генератор статического API `/api/v1/*` |
| [`VoxelEvolution-Releases`](https://github.com/SpectraLabGames/VoxelEvolution-Releases) | Публичные сборки и релизные пакеты **VoxelEvolution** |
| [`SpectraHub-Releases`](https://github.com/SpectraLabGames/SpectraHub-Releases) | Публичные сборки лаунчера **SpectraHub** и рантаймы |

### Статический API (`/api/v1/*`)

Все эндпоинты генерируются из единого источника правды `content/` скриптом `scripts/generate-api.mjs` и проверяются `scripts/verify-api.mjs`:

- `/api/v1/catalog.json` — каталог проектов экосистемы (игры, приложения, в планах)
- `/api/v1/game-manifest.json` — манифест релизов **VoxelEvolution**
- `/api/v1/launcher-manifest.json` — манифест релизов **SpectraHub**
- `/api/v1/runtimes.json` — список требуемых рантаймов
- `/api/v1/changelogs.json` — структурированные чейнджлоги релизов

### Локальная разработка

Требования: Node.js 20+ и npm.

```bash
npm install              # Установка зависимостей
npm run generate:api     # Генерация public/api/v1/* из content/
npm run dev              # Генерация API + локальный dev-сервер Astro
npm run build            # Генерация API + astro check + astro build + verify:api
npm run verify:api       # Проверка валидности сгенерированного API в dist/api/v1/*
npm run check:limits     # Проверка лимита <= 500 строк на файл и UTF-8 без BOM
npm run preview          # Локальный предпросмотр собранного dist/
```

---

## License / Лицензия

Copyright (c) 2026 **SpectraLabGames**. All Rights Reserved. See [LICENSE](LICENSE) for details.
