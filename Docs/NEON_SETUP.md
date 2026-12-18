# Настройка Neon PostgreSQL и Managed Better Auth для Spectra-Web

Краткая пошаговая памятка по подключению базы данных **Neon PostgreSQL** и сервиса авторизации **Neon Managed Better Auth** к порталу **Spectra-Web**.

> **Важно по безопасности:** никогда не добавляйте в репозиторий строки подключения (`DATABASE_URL`), пароли, API-ключи или токены. В клиентский код Astro передаются **только** публичные URL (`PUBLIC_NEON_AUTH_URL` и `PUBLIC_NEON_API_URL`).

---

## Шаг 1. Применить SQL-миграцию в Neon SQL Editor

1. Откройте ваш проект в консоли [Neon](https://console.neon.tech/) и перейдите в раздел **SQL Editor**.
2. Откройте файл [001_spectra_schema.sql](../database/migrations/001_spectra_schema.sql) из этого репозитория.
3. Скопируйте содержимое файла целиком и выполните его одним запросом (**Run**).
4. Миграция идемпотентна (`IF NOT EXISTS`) и создаст таблицы:
   - `spectra_profiles` — профили пользователей Spectra Account;
   - `spectra_cloud_settings` — облачные настройки (`voxelevolution`, `spectrahub`);
   - `spectra_cloud_blueprints` — метаданные чертежей `.vestruct` (лимит 2 МБ);
   - `spectra_cloud_avatars` — метаданные аватаров `.veavatar` (лимит 2 МБ).

---

## Шаг 2. Настроить `Trusted Origins` в Neon Managed Better Auth

Чтобы браузер мог безопасно отправлять cookie-сессии (`credentials: 'include'`) с GitHub Pages и локального dev-сервера:

1. В консоли Neon откройте настройки **Auth (Better Auth)** вашего проекта.
2. В разделе **Trusted Origins** добавьте оба адреса (без завершающего `/`):
   - `https://spectralabgames.github.io`
   - `http://localhost:4321`
3. Скопируйте публичный **Auth URL** эндпоинта Neon Managed Better Auth (например, `https://<project-auth-host>/neondb/auth`).

---

## Шаг 3. Прописать `PUBLIC_NEON_AUTH_URL` локально и на GitHub

### Локальная разработка (`.env`)

1. Скопируйте `.env.example` в `.env` в корне репозитория (`.env` уже исключён в `.gitignore`):
   ```bash
   cp .env.example .env
   ```
2. Укажите ваш публичный URL в `.env`:
   ```env
   PUBLIC_NEON_AUTH_URL=https://<ваш-эндпоинт-neon-auth>
   PUBLIC_NEON_API_URL=
   ```
3. Перезапустите `npm run dev`. Страница `/account` и `/auth/launcher-callback` автоматически переключатся в активный режим.

### Автодеплой на GitHub Pages (`Repository Variables`)

1. Откройте репозиторий `SpectraLabGames/SpectraLabGames.github.io` на GitHub.
2. Перейдите в **Settings → Secrets and variables → Actions → вкладка Variables**.
3. Нажмите **New repository variable** и добавьте:
   - Name: `PUBLIC_NEON_AUTH_URL`
   - Value: ваш публичный URL Neon Managed Better Auth.
4. *(Опционально, для Фазы 2.2)* Добавьте переменную `PUBLIC_NEON_API_URL` с URL вашего Neon Functions API.
5. Запустите повторный деплой (или сделайте push в `main`): workflow `.github/workflows/deploy.yml` автоматически пробросит обе переменные на шаге `npm run build`.

> Если переменные ещё не заданы, сайт собирается и работает без ошибок: `/account` отображает аккуратную плашку «Подключение Neon Auth: ожидается URL».
