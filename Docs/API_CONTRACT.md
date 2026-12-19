# Spectra Static API Contract (`/api/v1/*`)

Документ описывает стабильный JSON/Markdown контракт статического API платформы **Spectra**, публикуемого на GitHub Pages и потребляемого единым лаунчером **SpectraHub**.

Базовый URL берётся из `site.config.json`:
```text
<siteBaseUrl>/api/v1/
```
По умолчанию для `SpectraLabGames/SpectraLabGames.github.io`:
```text
https://spectralabgames.github.io/api/v1/
```

Источники бинарных релизов разделены по репозиториям:
- Релизы игры **VoxelEvolution** (`game-manifest.json`): `SpectraLabGames/VoxelEvolution-Releases`
  `https://github.com/SpectraLabGames/VoxelEvolution-Releases/releases/download/<tag>/<file>`
- Релизы лаунчера **SpectraHub** (`launcher-manifest.json`) и рантаймы (`runtimes.json`): `SpectraLabGames/SpectraHub-Releases`
  `https://github.com/SpectraLabGames/SpectraHub-Releases/releases/download/<tag>/<file>`

---

## 1. Эндпоинты `/api/v1/*`

| Путь | Тип | Назначение |
| --- | --- | --- |
| `/api/v1/catalog.json` | `application/json` | Каталог игр и приложений экосистемы Spectra (`content/projects/*.json`) |
| `/api/v1/game-manifest.json` | `application/json` | Каталог релизов игры `VoxelEvolution` (ссылки на `VoxelEvolution-Releases`) |
| `/api/v1/launcher-manifest.json` | `application/json` | Каталог релизов `SpectraHub` для самообновления (ссылки на `SpectraHub-Releases`) |
| `/api/v1/runtimes.json` | `application/json` | Список требуемых рантаймов (`dotnet-10.0-win-x64.zip` из `SpectraHub-Releases`, тег `runtime-dotnet10`) |
| `/api/v1/changelogs/index.json` | `application/json` | Индекс всех доступных файлов чейнджлогов и публичных девлогов |
| `/api/v1/changelogs/game/<tag>.<locale>.md` | `text/markdown` | Чейнджлог релиза игры (`ru`, `en`) |
| `/api/v1/changelogs/launcher/<tag>.<locale>.md` | `text/markdown` | Чейнджлог релиза лаунчера (`ru`, `en`) |
| `/api/v1/devlogs/{ru,en}/<app_id>/<version>.md` | `text/markdown` | Публичные девлоги проектов экосистемы (`spectrahub`, `voxelevolution`, будущие `<app_id>`) |

Все ответы отдаются в кодировке `UTF-8` без BOM.

---

## 2. Схема `game-manifest.json`

```json
{
  "schemaVersion": "1.0",
  "product": "game",
  "generatedAtUtc": "2026-12-18T00:00:00.000Z",
  "apiBaseUrl": "https://spectralabgames.github.io/api/v1",
  "releasesRepo": "SpectraLabGames/VoxelEvolution-Releases",
  "channels": {
    "alpha": "0.4.6.1.8.0-alpha",
    "beta": null,
    "stable": null
  },
  "releases": [
    {
      "version": "0.4.6.1.8.0-alpha",
      "tag": "v0.4.6.1.8.0-alpha",
      "channel": "alpha",
      "published": false,
      "publishedAtUtc": "2026-12-18T00:00:00Z",
      "requiredRuntimeId": "dotnet-10.0-win-x64",
      "minLauncherVersion": "0.1.0.0.0.0-alpha",
      "title": {
        "ru": "VoxelEvolution 0.4.6.1.8.0-alpha",
        "en": "VoxelEvolution 0.4.6.1.8.0-alpha"
      },
      "summary": {
        "ru": "Краткое описание релиза.",
        "en": "Short release summary."
      },
      "changelogs": {
        "ru": "https://spectralabgames.github.io/api/v1/changelogs/game/v0.4.6.1.8.0-alpha.ru.md",
        "en": "https://spectralabgames.github.io/api/v1/changelogs/game/v0.4.6.1.8.0-alpha.en.md"
      },
      "binPack": {
        "id": "bin-win-x64",
        "rid": "win-x64",
        "releaseTag": "v0.4.6.1.8.0-alpha",
        "fileName": "VoxelEvolution-0.4.6.1.8.0-alpha-bin-win-x64.zip",
        "url": "https://github.com/SpectraLabGames/VoxelEvolution-Releases/releases/download/v0.4.6.1.8.0-alpha/VoxelEvolution-0.4.6.1.8.0-alpha-bin-win-x64.zip",
        "size": 0,
        "sizeBytes": 0,
        "sha256": "0000000000000000000000000000000000000000000000000000000000000000",
        "entryPoint": "VoxelEvolution.exe"
      },
      "assetPacks": [
        {
          "id": "assets-core",
          "releaseTag": "v0.4.6.1.8.0-alpha",
          "fileName": "VoxelEvolution-0.4.6.1.8.0-alpha-assets-core.zip",
          "url": "https://github.com/SpectraLabGames/VoxelEvolution-Releases/releases/download/v0.4.6.1.8.0-alpha/VoxelEvolution-0.4.6.1.8.0-alpha-assets-core.zip",
          "size": 0,
          "sizeBytes": 0,
          "sha256": "0000000000000000000000000000000000000000000000000000000000000000"
        }
      ],
      "assetIndex": {
        "releaseTag": "v0.4.6.1.8.0-alpha",
        "fileName": "VoxelEvolution-0.4.6.1.8.0-alpha-asset-index.json",
        "url": "https://github.com/SpectraLabGames/VoxelEvolution-Releases/releases/download/v0.4.6.1.8.0-alpha/VoxelEvolution-0.4.6.1.8.0-alpha-asset-index.json",
        "size": 0,
        "sizeBytes": 0,
        "sha256": "0000000000000000000000000000000000000000000000000000000000000000"
      }
    }
  ]
}
```

### Поля `ReleaseEntry`
- `version` (`string`, обязательное): версия без префикса `v`.
- `tag` (`string`, обязательное): GitHub Release тег (например, `v0.4.6.1.8.0-alpha`).
- `channel` (`"alpha" | "beta" | "stable"`, обязательное): канал распространения.
- `published` (`boolean`, обязательное): `false`, если бинарники ещё готовятся к публикации в соответствующем Releases-репозитории.
- `publishedAtUtc` (`string`, обязательное): дата публикации в ISO-8601 UTC.
- `requiredRuntimeId` (`string`, опционально): ссылка на `id` из `runtimes.json`.
- `minLauncherVersion` (`string`, опционально): минимальная совместимая версия **SpectraHub**.
- `changelogs` (`Record<"ru" | "en", string>`, обязательное): прямые URL к Markdown-файлам чейнджлогов.
- `binPack`, `assetPacks[]`, `assetIndex` (для игры): каждый пак поддерживает индивидуальный `releaseTag`, что позволяет неизменным пакам (`assets-audio`, `assets-textures`) ссылаться на предыдущий тег без перезагрузки.

---

## 3. Схема `launcher-manifest.json`

Структура идентична `game-manifest.json`, с отличиями:
- `product`: `"launcher"`.
- `releasesRepo`: `"SpectraLabGames/SpectraHub-Releases"`.
- Все URL артефактов (`SpectraHub-<version>-<rid>.zip`) указывают на `https://github.com/SpectraLabGames/SpectraHub-Releases/releases/download/<releaseTag>/<fileName>`.
- В каждом релизе дополнительно доступны поля:
  - `mandatory` (`boolean`): требуется ли принудительное обновление лаунчера.
  - `minSupportedVersion` (`string | null`): минимальная версия лаунчера, способная обновиться автоматически.
  - `installer` (`object`, опционально): метаданные автономного Windows-установщика (`fileName`, `url`, `sha256`, `sizeBytes`, `placeholder`) для главной кнопки скачивания на сайте; архив `.zip` в `artifacts[]` сохраняется для фонового самообновления.

---

## 4. Схема `runtimes.json`

```json
{
  "schemaVersion": "1.0",
  "generatedAtUtc": "2026-12-18T00:00:00.000Z",
  "releasesRepo": "SpectraLabGames/SpectraHub-Releases",
  "runtimes": [
    {
      "id": "dotnet-10.0-win-x64",
      "name": ".NET 10.0 Desktop Runtime (win-x64)",
      "runtimeFamily": "dotnet",
      "majorMinor": "10.0",
      "version": "10.0.0",
      "rid": "win-x64",
      "releaseTag": "runtime-dotnet10",
      "fileName": "dotnet-10.0-win-x64.zip",
      "archiveFormat": "zip",
      "downloadUrl": "https://github.com/SpectraLabGames/SpectraHub-Releases/releases/download/runtime-dotnet10/dotnet-10.0-win-x64.zip",
      "sha256": "0000000000000000000000000000000000000000000000000000000000000000",
      "sizeBytes": 0,
      "installArgs": ["/install", "/quiet", "/norestart"],
      "detection": {
        "command": "dotnet",
        "args": ["--list-runtimes"],
        "expectedPrefix": "Microsoft.WindowsDesktop.App 10.0."
      },
      "placeholder": true
    }
  ]
}
```

---

## 5. Схема `changelogs/index.json`

```json
{
  "schemaVersion": "1.0",
  "generatedAtUtc": "2026-12-18T00:00:00.000Z",
  "items": [
    {
      "product": "game",
      "version": "0.4.6.1.8.0-alpha",
      "tag": "v0.4.6.1.8.0-alpha",
      "channel": "alpha",
      "published": false,
      "publishedAtUtc": "2026-12-18T00:00:00Z",
      "locales": {
        "ru": "https://spectralabgames.github.io/api/v1/changelogs/game/v0.4.6.1.8.0-alpha.ru.md",
        "en": "https://spectralabgames.github.io/api/v1/changelogs/game/v0.4.6.1.8.0-alpha.en.md"
      }
    },
    {
      "product": "spectrahub",
      "version": "0.3.0.2.0.0-alpha",
      "tag": "v0.3.0.2.0.0-alpha",
      "channel": "alpha",
      "published": true,
      "publishedAtUtc": "2026-12-19T00:00:00Z",
      "locales": {
        "ru": "https://spectralabgames.github.io/api/v1/devlogs/ru/spectrahub/v0.3.0.2.0.0-alpha.md",
        "en": "https://spectralabgames.github.io/api/v1/devlogs/en/spectrahub/v0.3.0.2.0.0-alpha.md"
      }
    }
  ]
}
```

### Структура публичных девлогов (`/api/v1/devlogs/`)
Исходные публичные девлоги хранятся в `content/devlogs/` и при сборке (`npm run generate:api`) публикуются в `public/api/v1/devlogs/` (UTF-8 без BOM, переводы строк LF) с автоматической регистрацией в `changelogs/index.json`:
```text
public/api/v1/devlogs/
├── ru/
│   ├── spectrahub/<version>.md
│   ├── voxelevolution/<version>.md
│   └── <app_id>/<version>.md
└── en/
    ├── spectrahub/<version>.md
    ├── voxelevolution/<version>.md
    └── <app_id>/<version>.md
```
Публичные файлы девлогов не должны содержать локальные пути ПК, секреты, внутренние отчёты сборки или приватные ссылки.

---

## 6. Схема `catalog.json`

```json
{
  "schemaVersion": "1.0",
  "generatedAtUtc": "2026-12-18T00:00:00.000Z",
  "siteBaseUrl": "https://spectralabgames.github.io",
  "projects": [
    {
      "slug": "voxelevolution",
      "type": "game",
      "status": "alpha",
      "featured": true,
      "order": 1,
      "releasesRepo": "SpectraLabGames/VoxelEvolution-Releases",
      "manifestPath": "/api/v1/game-manifest.json",
      "manifestUrl": "https://spectralabgames.github.io/api/v1/game-manifest.json",
      "pageUrl": "https://spectralabgames.github.io/projects/voxelevolution",
      "platforms": ["Windows x64"],
      "encyclopediaEnabled": true,
      "ru": {
        "name": "VoxelEvolution",
        "tagline": "...",
        "summary": "...",
        "features": ["..."],
        "techStack": ["..."],
        "systemRequirements": ["..."]
      },
      "en": {
        "name": "VoxelEvolution",
        "tagline": "...",
        "summary": "...",
        "features": ["..."],
        "techStack": ["..."],
        "systemRequirements": ["..."]
      }
    }
  ]
}
```

---

## 7. Правила совместимости
1. Новые опциональные поля могут добавляться в `/api/v1/*` без смены версии; **SpectraHub** должен игнорировать неизвестные свойства JSON.
2. Удаление или переименование существующих полей допускается только в новой версии `/api/v2/*`.
3. Массивы `releases` всегда отсортированы от новых релизов к старым (по `publishedAtUtc` по убыванию, при равенстве — по `version` лексикографически по убыванию).

---

## 8. Авторизация SpectraHub (`/auth/launcher-callback`)

Для входа в десктопный лаунчер **SpectraHub** используется браузерный handoff-поток через страницу `/auth/launcher-callback`:

1. **Запуск из лаунчера**: `SpectraHub` поднимает локальный loopback HTTP-сервер на `http://127.0.0.1:<port>/callback` (`port` в диапазоне `1024..65535`) и открывает системный браузер по адресу:
   ```text
   https://spectralabgames.github.io/auth/launcher-callback?port=<port>&state=<state>
   ```
2. **Валидация параметров**: страница проверяет, что `port` — целое число `1024..65535`, а `state` — непустая строка длиной `<= 512` без пробелов и переводов строк. Для защиты от Open Redirect переход разрешён **только** на `http://127.0.0.1:<port>/callback`.
3. **Проверка сессии**: страница вызывает `GET ${PUBLIC_NEON_AUTH_URL}/get-session` с `credentials: 'include'`. Если пользователь не вошёл, ему предлагается авторизоваться на `/account?returnTo=...` с автоматическим возвратом на `/auth/launcher-callback`.
4. **Получение подписанного JWT**: при наличии активной браузерной сессии страница запрашивает свежий подписанный JWT через `GET ${PUBLIC_NEON_AUTH_URL}/token` с `credentials: 'include'` (читая поле `token` из JSON-ответа и/или заголовок `set-auth-jwt`) и проверяет, что получен именно 3-сегментный JWT (`header.payload.signature`).
   - Если получить валидный 3-сегментный JWT не удалось, страница отображает ошибку с кнопкой повторного входа и **не** выполняет редирект с сырым `session.token`.
5. **Передача токена в лаунчер**: страница выполняет top-level редирект (`window.location.assign`) на локальный callback-адрес (чтобы избежать блокировок Mixed Content / Private Network Access):
   ```text
   http://127.0.0.1:<port>/callback?code=<signed_jwt>&state=<state>
   ```
   - В параметре `code` передаётся **готовый подписанный Neon JWT** (3 сегмента), а не сырой `session.token`.
   - Сырые пароли и браузерные `HttpOnly`-cookies (`__Secure-better-auth.session_token`) в URL и параметрах не передаются.
