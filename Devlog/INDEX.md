# Devlog — Spectra-Web

Хронологический журнал изменений веб-инфраструктуры **Spectra-Web**.

- [v0.2.5.0.0.0](v0.2.5.0.0.0.md) — Удалена плашка про оффлайн-режим на `/account`, убраны чертежи `.vestruct` и аватары `.veavatar` из UI облачного профиля, очищены технические dev-подписи в карточке облачных данных и на экране входа.
- [v0.2.4.0.0.0](v0.2.4.0.0.0.md) — Очистка главной страницы от блока внутренней дорожной карты и dev-бейджей на `/account`, кнопки и ссылки в футере на публичные GitHub-репозитории (`SpectraLabGames.github.io`, `VoxelEvolution-Releases`, `SpectraHub-Releases`), добавлены двуязычный `README.md` и `LICENSE` (All Rights Reserved).
- [v0.2.3.0.0.0](v0.2.3.0.0.0.md) — Гостевая верификация Email до входа на `/account` (включая кнопку при ошибке `Email not verified`) и фикс автозаполнения; масштабируемый каталог `/projects` с якорями `#games` / `#apps` / `#upcoming`, страницами `/projects/<slug>` и статическим API `/api/v1/catalog.json`.
- [v0.2.2.0.0.0](v0.2.2.0.0.0.md) — Усиление безопасности и UX страницы Spectra Account (`/account`): переключатели видимости, подтверждение и индикатор надёжности пароля, верификация Email, восстановление и смена пароля, управление активными сессиями, кнопка копирования User ID и правка `deploy.yml`.
- [v0.2.1.0.0.0](v0.2.1.0.0.0.md) — Переезд портала и релизных репозиториев в организацию GitHub **SpectraLabGames** и на корневой домен `https://spectralabgames.github.io`, защита от двойных слэшей в URL и контакты студии в футере.
- [v0.2.0.0.0.0](v0.2.0.0.0.0.md) — Фаза 2.1: выравнивание пака `assets-data`, SQL-миграция Neon PostgreSQL (`001_spectra_schema.sql`), клиент Neon Managed Better Auth, рабочий интерфейс `/account` и защищённый `/auth/launcher-callback` для **SpectraHub**.
- [v0.1.1.0.0.0](v0.1.1.0.0.0.md) — Ребрендинг портала в **Spectra** / **SpectraHub**, разделение репозиториев релизов (`VoxelEvolution-Releases` и `SpectraHub-Releases`), HTML-рендеринг Markdown-чейнджлогов.
- [v0.1.0.0.0.0](v0.1.0.0.0.0.md) — Фаза 1: инициализация Astro + TypeScript, единый источник правды `content/`, генератор статического API `/api/v1/*`, документация и автодеплой на GitHub Pages.
