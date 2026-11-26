# BZRMarketis (Marketis.by)

Медиа-портал о маркетинге в Беларуси: новости, кейсы, аналитика, глоссарий, каталог агентств и страницы авторов.

**Сайт:** https://marketis.by  
**Репозиторий:** Laravel API + админка Moonshine + публичный фронтенд Next.js  
**Дата описания:** 22 сентября 2026

---

## Назначение

Редакционная CMS и публичный сайт. Редакторы ведут контент в админке, посетители и поисковики получают HTML через SSR.

Основные разделы:

| Раздел | URL | Суть |
|--------|-----|------|
| Главная | `/` | Лента статей, топ, баннеры, поиск |
| Статья | `/{транслит-заголовка}-{id}` | Полный материал, теги, JSON-LD |
| Рубрика | `/topic/{slug}` | Список материалов раздела |
| Глоссарий | `/glossary`, `/glossary/{slug}` | Термины и категории |
| Компании | `/company`, `/company/{slug}` | Каталог агентств |
| Авторы | `/author`, `/author/{slug}` | Авторы и эксперты, их материалы |
| О проекте | `/about` | О редакции |
| Sitemap | `/sitemap.xml` | XML, проксируется с Laravel API |

Аналитика: Яндекс.Метрика, Google Tag.

---

## Стек

| Слой | Технологии |
|------|------------|
| Frontend | Next.js **12.1** (Pages Router), React **17**, Sass, `next/image`, PM2 |
| Backend | Laravel **10**, PHP **8.1+**, Eloquent / Query Builder |
| Админка | Moonshine **2.x** |
| БД | MySQL (`bzr_marketis`) |
| Кэш | Redis (`predis`) |
| Продакшен | nginx → Next.js (PM2, порт 3000) и php-fpm 8.2 (`/api`, `/admin`) |

Рендеринг публичных страниц — **SSR** (`getServerSideProps`). Контент для ботов есть в HTML, без ожидания клиентского JS.

---

## Архитектура запроса

```
Браузер
  → nginx (443)
      → Next.js PM2 :3000     все HTML-страницы
          → fetch {BACKEND}/api/...   (SSR)
      → php-fpm               /api и /admin
          → Laravel → MySQL / Redis
```

Фронтенд ходит в API по `NEXT_PUBLIC_BACKEND_URL` (прод: `https://marketis.by`).  
Каноникал URL собирается через `frontend/utils/seo.js` (`NEXT_PUBLIC_SITE_URL`).

---

## Структура репозитория

```
BZRMarketis/
├── frontend/          публичный сайт (Next.js)
│   ├── pages/         маршруты Pages Router
│   ├── components/    Layouts, List, Sidebar, Author, Banner, SEO
│   ├── lib/           fetchCategories, parseContent
│   ├── utils/         seo, jsonLd, decodeHtml, transliterate
│   ├── context/       категории для шапки
│   └── styles/        SCSS
├── backend/           API + Moonshine
│   ├── app/Http/Controllers/Backend/   публичное JSON API
│   ├── app/Models/
│   ├── app/MoonShine/                  ресурсы админки
│   ├── app/Services/                   SitemapService
│   └── routes/api.php
├── python/            скрипты калькуляторов и `venv/`
└── doc/               аудиты, инциденты, это описание
```

Корневой `README.md` — обзор стека и ссылки сюда. Docker Compose в репозитории нет. Прод-фронт: `frontend/ecosystem.prod.config.js`, процесс PM2 `marketis`, каталог `/var/www/BZRMarketis/frontend`. Рядом на сервере отдельно крутится `marketis.tech` из `/var/www/BZRMarketisSite` — это не этот репозиторий.

---

## Доменная модель

Центральная сущность — **страница (Page)**: статья с заголовком, описанием, HTML-контентом, обложкой, флагами `active` / `top` / `vip`.

| Модель | Назначение |
|--------|------------|
| `Page` | Статья / материал |
| `Category` | Категория страницы |
| `Tag` | Рубрика (раздел сайта, `/topic/...`) |
| `PageTags` | Связь страница ↔ тег |
| `Banner` | Рекламные блоки |
| `GlossaryTerm`, `GlossaryCategory` | Глоссарий |
| `Company`, `City`, `CompanyTag` | Каталог агентств |
| `PageTagCompany` | Связь страница ↔ компания |
| `Author`, `PageAuthor` | Авторы и привязка к материалам |
| `User`, `UserRole` | Пользователи админки |

Связи многие-ко-многим идут через явные pivot-модели (`page_tags`, `page_authors`, `page_tag_companies`, `glossary_term_categories`). Это отражено в меню Moonshine отдельными пунктами.

URL статей на фронте **не хранится slug в БД**: путь собирается как транслитерация заголовка + `id`. Идентификатор в конце пути — источник истины для API.

---

## Публичное API

Базовый префикс: `/api`. Авторизация Sanctum есть только на `/api/user`; остальные GET-эндпоинты открыты для SSR.

| Метод | Путь | Назначение |
|-------|------|------------|
| GET | `/api/page/` | Главная: до 300 активных страниц, баннеры, категории |
| GET | `/api/article/{id}` | Статья, теги, категория, баннеры |
| GET | `/api/search?s=` | Поиск по title (HTML из заголовка снимается) |
| GET | `/api/tags` | Список тегов / рубрик |
| GET | `/api/category/{id}` | Категория |
| GET | `/api/slug/{id}` | Данные по slug/id |
| GET | `/api/glossary` | Список терминов |
| GET | `/api/glossary/search` | Поиск терминов |
| GET | `/api/glossary/slug/{term}` | Карточка термина |
| GET | `/api/company` | Список компаний |
| GET | `/api/company/slug/{company}` | Карточка компании |
| GET | `/api/author` | Список авторов |
| GET | `/api/author/slug/{author}` | Автор и его материалы |
| GET | `/api/sitemap` | XML sitemap |
| POST | `/api/tools/churn-rate` | Калькулятор Churn Rate |
| POST | `/api/tools/retention-rate` | Калькулятор Retention Rate |
| POST | `/api/tools/gtm` | Калькулятор GTM |
| POST | `/api/tools/lfl` | Калькулятор LFL |
| POST | `/api/tools/xyz` | XYZ-анализ |

Контроллеры лежат в `App\Http\Controllers\Backend\*`, хотя обслуживают публичный сайт, а не админку.

---

## Админка (Moonshine)

URL: `/admin` (php-fpm). Меню:

1. **Пользователи** — пользователи, роли  
2. **Ресурсы** — категории, страницы, теги, теги страниц, баннеры  
3. **Глоссарий** — категории, термины, связи  
4. **Каталог агентств** — города, компании, теги, связи  
5. **Авторы и эксперты** — авторы, авторы и страницы  

Часть пунктов скрыта для роли `user_role_id = 2`. Контент страниц — HTML из визуального редактора; на фронте его разбирает `lib/parseContent.js` (таблицы) и `decodeHtml`.

---

## Frontend: страницы и общие компоненты

| Файл | Маршрут |
|------|---------|
| `pages/index.js` | `/` |
| `pages/[slug].js` | статья |
| `pages/topic/[slug].js` | рубрика |
| `pages/glossary/index.js`, `[slug].js` | глоссарий |
| `pages/company/index.js`, `[slug].js` | компании |
| `pages/author/index.js`, `[slug].js` | авторы |
| `pages/about.js` | о проекте |
| `pages/sitemap.xml.js` | sitemap |

Общие вещи:

- `components/Layouts/` — шапка, каркас  
- `components/SeoHead.js` + `utils/seo.js` + `utils/jsonLd.js` — мета и Schema.org  
- `components/List/Article.js` — лента, клиентская пагинация (20), поиск  
- `_app.js` — Layout, категории через `getInitialProps`, JSON-LD WebSite  
- `_document.js` — `lang="ru"`

Пагинация ленты и списка постов автора — **клиентская** (срез уже загруженного массива), отдельные URL страниц нет.

---

## SEO (как задумано)

- SSR на всех основных страницах  
- Canonical через `canonicalUrl()` и `NEXT_PUBLIC_SITE_URL` (на части страниц ещё старый `http://` + `req.headers.host`)  
- JSON-LD: WebSite в `_app`, NewsArticle и BreadcrumbList на статье  
- Sitemap: Laravel `SitemapService` → `/api/sitemap` → Next `/sitemap.xml`  
- OG-превью намеренно отключено заглушкой `/images/icon/empty.png`

Подробный разбор: [analys.md](analys.md), [seo.md](seo.md), [json-ld-testing.md](json-ld-testing.md).

---

## Окружение и запуск

Фронтенд (`frontend/.env.local`):

- `NEXT_PUBLIC_BACKEND_URL` — origin API  
- `NEXT_PUBLIC_API_URL` — `{origin}/api`  
- `NEXT_PUBLIC_SITE_URL` — каноникал  
- `NEXT_PUBLIC_YANDEX_METRIKA_ID`

Бэкенд: MySQL, Redis, `APP_URL=https://marketis.by`. Секреты только в `.env`, в git не класть.

```bash
# frontend
cd frontend && npm run dev     # :3000
npm run build && npm start

# backend
cd backend && php artisan serve
```

Прод-фронт: `pm2 start ecosystem.prod.config.js` (процесс `marketis`, `next start -p 3000`).

---

## Интеграция Python (Калькуляторы)

Виджеты глоссария считают формулы на сервере.

**Архитектура вызова:**
Браузер (React) → `POST /api/tools/...` → Laravel (`Process::run`) → скрипт в `python/` → stdout JSON → фронтенд.

| Метка `data-calculator` | Скрипт | Маршрут | Куда ставится автоматически |
|-------------------------|--------|---------|------------------------------|
| `churn` | `python/churn_rate_calculator.py` | `POST /api/tools/churn-rate` | slug `bilbord-8` или id `8` |
| `retention` | `python/retention_rate_calculator.py` | `POST /api/tools/retention-rate` | slug `bilbord-8` или id `8` |
| `gtm` | `python/gtm_calculator.py` | `POST /api/tools/gtm` | slug `go-to-market-strategy-62` или id `62` |
| `lfl` | `python/lfl_comprehensive_calculator.py` | `POST /api/tools/lfl` | slug `lfl-analiz-63` или id `63` |
| `xyz` | `python/xyz_analyzer.py` | `POST /api/tools/xyz` | slug `xyz-analiz-64` или id `64` |

Компоненты подключены в `frontend/pages/glossary/[slug].js`. Если в HTML термина уже есть `data-calculator`, автодобавление не срабатывает (`frontend/lib/parseContent.js`).

Churn и Retention без `NEXT_PUBLIC_API_URL` ходят на `https://marketis.by/api`. GTM, LFL и XYZ в том же случае подставляют `https://marketis.tech/api`. Рабочий env этого репозитория — `frontend/.env.local` с `https://marketis.by/api`.

**Как устроен запуск:**
1. Скрипты лежат в `python/`, виртуальное окружение — `python/venv/`.
2. Пути задаёт `backend/config/python.php`: `PYTHON_BIN` и `PYTHON_SCRIPTS_PATH` (по умолчанию каталог рядом с `backend/`).
3. После правки конфига: `cd backend && php artisan config:clear`, иначе API отвечает `503` («Калькулятор временно недоступен»).
4. Классы `php artisan python:*` лежат в `backend/app/Console/`, но `Kernel` грузит только `app/Console/Commands`, этого каталога нет. Команды в `artisan list` не появляются. Демо — `python/venv/bin/python python/<script>.py --demo`.

---

## Сопутствующая документация

| Файл | Тема |
|------|------|
| [churn-rate-calculator.md](churn-rate-calculator.md) | Калькулятор Churn Rate |
| [retention-rate-calculator.md](retention-rate-calculator.md) | Калькулятор Retention Rate |
| [gtm-calculator.md](gtm-calculator.md) | Калькулятор GTM |
| [lfl-calculator.md](lfl-calculator.md) | Калькулятор LFL |
| [xyz-calculator.md](xyz-calculator.md) | XYZ-анализ |
| [pm2-restart.md](pm2-restart.md) | Пересборка и рестарт PM2 |
| [analys.md](analys.md) | SEO-аудит по коду |
| [semantics.md](semantics.md) / [reportSemanitic.md](reportSemanitic.md) | семантика |
| [adaptivity-styles-audit.md](adaptivity-styles-audit.md) | вёрстка |
| [incident-empty-news-2026-07-20.md](incident-empty-news-2026-07-20.md) | пустая лента |
| [loading.md](loading.md) | нагрузка |
| [../backend/Doc/reliability-fault-tolerance.md](../backend/Doc/reliability-fault-tolerance.md) | отказоустойчивость |
| [../backend/Doc/api-rate-limit-429.md](../backend/Doc/api-rate-limit-429.md) | 429 |
| [../backend/Doc/memory-exhausted-file-cache.md](../backend/Doc/memory-exhausted-file-cache.md) | память / file cache |

---

## Известные ограничения

Кратко, без дублирования аудитов:

1. Next 12 / React 17 — устаревший стек.  
2. Главная и авторы отдают большой JSON, пагинация на клиенте.  
3. Падение API часто маскируется HTTP 200 и пустым контентом.  
4. Один процесс Next.js, узкий пул php-fpm.  
5. Feature-тесты API: `SearchTest`, `GtmRouteTest`, `LflRouteTest`, `XyzRouteTest`. Маршрутных тестов Churn и Retention нет. UI-тесты калькуляторов лежат в `frontend/components/Glossary/*.test.js`, Jest в `package.json` не подключён.  
6. Качество SEO и разметки неравномерное: статьи уже на `SeoHead` / JSON-LD, авторы и часть листингов — ещё нет.

Приоритет доработки: серверная пагинация и кэш ленты → единый SEO-слой на всех страницах → явная ошибка вместо пустого 200 → затем апгрейд Next.
