# Анализ отказоустойчивости BZRMarketis под нагрузкой

**Дата:** 16 июля 2026  
**Охват:** статический анализ кода (`frontend/`, `backend/`), документация (`doc/pm2-restart.md`, `backend/Doc/memory-exhausted-file-cache.md`, `doc/refactoring.md`), `backend/storage/logs/laravel.log`  
**Ограничения:** live-нагрузочное тестирование (k6, Locust, ab), nginx/php-fpm конфиги на сервере, pm2-логи, метрики RAM/CPU **не проверялись**. Выводы основаны на архитектуре и коде.

---

## Сводка

| Уровень | Количество |
|---|---|
| Критичных рисков | **6** |
| Средних | **9** |
| Рекомендаций | **14** |

**Общая оценка:** **Низкая–средняя отказоустойчивость** — система работает на малом сервере (~3 GB RAM), с единственным инстансом Next.js, общим пулом php-fpm для API и админки, без кэширования основных API и с каскадными SSR-запросами. Исторический инцидент OOM-kill php-fpm (502 на всём сайте) документирован и частично исправлен, но архитектурные узкие места сохраняются.

---

## Контекст архитектуры

| Параметр | Значение |
|---|---|
| Backend | Laravel API (`/api/page`, `/api/article`, `/api/company`, `/api/glossary`, `/api/tags`, `/api/search`) |
| Frontend | Next.js **12.1.0**, Pages Router, **SSR** (`getServerSideProps` на всех страницах) |
| Процессы | PM2: **1 инстанс** `next start -p 3000` (`ecosystem.prod.config.js`: `instances: 1`) |
| PHP | php-fpm, `memory_limit = 256M` в `public/index.php` |
| Кэш | Redis для MoonShine и sitemap; **основные API без кэша** |
| Rate limit API | **60 req/min на IP** (`RouteServiceProvider.php`) |
| Сервер (из документации) | ~**3 GB RAM**, `pm.max_children = 3` для php-fpm |

### Цепочка запроса (типичная страница)

```
Браузер → nginx → Next.js (SSR) → fetch → Laravel API → MySQL
                ↓ (клиент)
           Header.js → fetch /api/tags → Laravel API → MySQL
```

Каждый просмотр страницы = **минимум 2 обращения к backend** (SSR + клиентское меню).

---

## Чеклист отказоустойчивости

| Пункт | Статус |
|---|---|
| Горизонтальное масштабирование frontend | ❌ (1 инстанс PM2) |
| Кэширование hot-path API | ❌ (кроме sitemap) |
| Graceful degradation при падении API | ❌ (пустая страница + HTTP 200) |
| Health checks / readiness probes | ❌ |
| Разделение admin и public php-fpm pools | ❌ |
| Rate limiting на search/тяжёлых эндпоинтах | ⚠️ (общий 60/min) |
| Пагинация на API | ❌ (limit 300 / load all) |
| ISR / CDN / stale-while-revalidate для страниц | ❌ (только sitemap) |
| Обработка 5xx в SSR | ⚠️ (частично) |
| Мониторинг OOM / 502 | ❌ (не в репозитории) |
| Исправлены TypeError в production-логе | ❌ |
| MoonShine memory fix | ✅ (в коде) |

---

## 1. Критичные риски

### 1.1 OOM-kill php-fpm → 502 на всём сайте

| Поле | Значение |
|---|---|
| **Источник** | `backend/Doc/memory-exhausted-file-cache.md` |
| **Симптом** | `systemctl status php8.2-fpm` → `oom-kill`; `/api/tags` и весь сайт → **502** |
| **Причина** | MoonShine сериализовал ~423 MB (`Page::all()` с `content`); на ~3 GB RAM + несколько воркеров php-fpm |
| **Статус** | Частично исправлено: Redis-кэш MoonShine, `select` без `content` в списках |
| **Остаточный риск** | Админка и API делят один пул php-fpm; рост контента или новый `BelongsTo` без `valuesQuery` → повтор |

**Решение:**
1. Отдельный php-fpm pool для `/admin` (меньший `pm.max_children`, изолирован от public API).
2. Алерт на OOM и 502 (systemd, nginx error log).
3. Периодически проверять `laravel.log` на `Allowed memory size exhausted`.

---

### 1.2 Узкое горло php-fpm: ~3 concurrent запроса

| Поле | Значение |
|---|---|
| **Документация** | `pm.max_children = 3` на малом RAM |
| **Влияние** | При 10+ одновременных пользователях очередь в php-fpm → рост TTFB, таймауты SSR Next.js |
| **Усугубляется** | Каждая SSR-страница = 1 PHP-запрос; Header добавляет ещё 1 с клиента |

**Решение:**
1. Кэшировать `/api/page/`, `/api/tags`, `/api/article/{id}` в Redis (TTL 60–300 с).
2. Увеличить RAM или вынести Redis/MySQL на отдельный хост.
3. Пересчитать `pm.max_children` после кэширования (меньше RAM на запрос).

---

### 1.3 TypeError в Company/Glossary API → 500 под любой нагрузкой

| Поле | Значение |
|---|---|
| **Файлы** | `CompanyController.php:41`, `GlossaryController.php:142`, `routes/api.php` |
| **Лог** | 3 записи `production.ERROR` в `laravel.log` (15–16 июля 2026) |
| **Причина** | `showCompany(int $companyId)` / `showGlossary(int $termId)`, Laravel передаёт **string** из URL |
| **Влияние** | SSR `/company/[slug]`, `/glossary/[slug]` → 500; лишняя нагрузка на exception handler |

**Решение (минимальный фикс):**
```php
public function showCompany(string $company): JsonResponse
{
    if (!ctype_digit($company)) {
        return response()->json(['message' => 'Company not found'], 404);
    }
    // ...
}
```

---

### 1.4 Главная страница: 300 статей на каждый SSR-запрос

| Поле | Значение |
|---|---|
| **Backend** | `PageController::indexPage()` — `limit(300)` с `description` |
| **Frontend** | `index.js` → `getServerSideProps` → весь массив в props |
| **Клиент** | `Article.js` показывает 20, но **все 300** сериализуются в HTML/JSON |

**Влияние под нагрузкой:**
- Тяжёлый SELECT + большой JSON на каждый hit главной
- Рост памяти Node.js при SSR
- Медленная гидратация

**Решение:**
1. API-пагинация: `GET /api/page?page=1&per_page=20`.
2. SSR только первой страницы; остальное — через `/page/2` (SSR) или ISR.
3. `Cache::remember('api.page.index', 120, ...)` на Laravel.

---

### 1.5 Дублирующие API-вызовы: SSR + клиентский Header

| Поле | Значение |
|---|---|
| **Файл** | `frontend/components/Layouts/Header.js:48` |
| **Поведение** | На **каждой** странице клиент делает `fetch('/api/tags')` |
| **Влияние** | ×2 нагрузка на API; при 502 в Header — «Ошибка загрузки разделов» на всех страницах |

**Решение:**
1. Загружать tags один раз в SSR (`_app.js` / Layout / `getInitialProps`).
2. Кэшировать `/api/tags` в Redis (данные меняются редко).

---

### 1.6 Единственный инстанс Next.js — SPOF frontend

| Поле | Значение |
|---|---|
| **Файл** | `frontend/ecosystem.prod.config.js` — `instances: 1` |
| **Влияние** | Падение/restart PM2 = downtime; нет балансировки |
| **SSR блокирующий** | Долгий `getServerSideProps` блокирует event loop |

**Решение:**
1. PM2 cluster: `instances: 'max'` или 2+ (с учётом RAM).
2. `pm2 reload` при деплое (zero-downtime).
3. nginx `proxy_next_upstream` + health check на `:3000`.

---

## 2. Средние риски

### 2.1 Отсутствие кэширования API (кроме sitemap)

| Эндпоинт | Кэш | Нагрузка |
|---|---|---|
| `GET /api/page/` | ❌ | DB + 300 rows каждый SSR главной/about |
| `GET /api/tags` | ❌ | Каждый page view (клиент) |
| `GET /api/article/{id}` | ❌ | Полный `content` + banners + tags |
| `GET /api/company` | ❌ | Все компании разом |
| `GET /api/glossary/` | ❌ | Все термины + категории |
| `GET /api/sitemap` | ✅ TTL 3600 | OK |

`Cache` импортирован в контроллерах, но **не используется** (кроме `SitemapService`).

---

### 2.2 Тяжёлый поиск: `REGEXP_REPLACE` по title

| Поле | Значение |
|---|---|
| **Файл** | `PageController::search()` строки 107–112 |
| **Проблема** | `REGEXP_REPLACE(title, '<[^>]*>', '') LIKE ?` на каждое слово — full scan |
| **Триггер** | Пользовательский поиск на главной (`Article.js:41`) |

**Решение:** полнотекстовый индекс MySQL (`FULLTEXT`), отдельная колонка `title_plain`, или Elasticsearch/Meilisearch при росте объёма.

---

### 2.3 Rate limit 60 req/min может резать SSR и ботов

| Поле | Значение |
|---|---|
| **Файл** | `RouteServiceProvider.php:28` |
| **Проблема** | SSR Next.js и клиентские fetch идут с IP сервера/пользователя; краулеры + пользователи → **429** |
| **search/glossary search** | Нет отдельного лимита — дорогие запросы под общим лимитом |

**Решение:**
1. Whitelist IP Next.js для internal API calls.
2. Отдельные лимиты: public read (выше) vs search (ниже).
3. Кэш результатов поиска по query hash.

---

### 2.4 Некорректная деградация при ошибках API

| Файл | Поведение |
|---|---|
| `index.js`, `about.js` | `catch` → пустые props, **HTTP 200**, пустая страница |
| `company/[slug].js` | Не проверяет `res.ok`, парсит JSON при 500 |
| `[slug].js`, `glossary/[slug].js` | ✅ `notFound: true` при ошибке |

**Влияние:** при частичном отказе API пользователи видят «живой» но пустой сайт; мониторинг не ловит 5xx на frontend.

**Решение:** общий `fetchBackend()` + `notFound` / custom `/500` + stale cache fallback.

---

### 2.5 ArticleController — лишние запросы на каждую статью

Файл: `backend/app/Http/Controllers/Backend/ArticleController.php`

- Banners одинаковы на всех статьях — **3–4 DB-запроса** вместо 1–2 с кэшем.
- `PageTags::where('page_id', $id)` — лишняя связь; достаточно `Page::with(...)`.

---

### 2.6 Glossary и Company — загрузка всего списка

- `GlossaryController::indexGlossary()` — `with(['glossaryTerm', 'glossaryCategory'])` + двойной `whereHas` без лимита.
- `CompanyController::indexCompany()` — все компании с relations.

При росте данных — линейный рост времени ответа и памяти SSR.

---

### 2.7 about.js дублирует тяжёлый `/api/page/`

`about.js:164` запрашивает тот же эндпоинт, что и главная (300 статей + categories + banners), хотя странице «О нас» нужна только часть данных.

---

### 2.8 SlugController — без лимита на посты тега

Файл: `backend/app/Http/Controllers/Backend/SlugController.php`

`PageTags::with(['page' => ...])->where('tag_id', $id)->get()` — популярный тег → большой JSON → медленный SSR topic-страницы.

---

### 2.9 Default `CACHE_DRIVER=file` в config

`config/cache.php:18` — fallback `file`. Если на prod `.env` не задаёт Redis, sitemap и MoonShine могут снова упереться в диск/память.

---

## 3. Диаграмма точек отказа

```mermaid
flowchart TD
    User[Пользователь] --> Nginx
    Nginx --> Next[Next.js PM2 x1]
    Next -->|SSR fetch| PHP[Laravel php-fpm x3]
    Next -->|Header CSR| PHP
    PHP --> MySQL[(MySQL)]
    PHP --> Redis[(Redis)]
    Admin[MoonShine /admin] --> PHP

    PHP -.->|OOM kill| Fail502[502 весь сайт]
    Next -.->|единственный процесс| FailDown[Downtime frontend]
    PHP -.->|очередь > 3| Slow[Таймауты SSR]
```

---

## 4. Рекомендации по приоритетам

### 🔴 Приоритет 1 — быстрые меры (1–3 дня)

| # | Действие | Эффект | Файлы |
|---|---|---|---|
| 1 | Fix TypeError `int` → `string` | Убрать 500 на company/glossary | `CompanyController.php`, `GlossaryController.php` |
| 2 | `Cache::remember` для `/api/page/`, `/api/tags`, banners | −70–90% DB на hot path | `PageController.php`, `TagController.php` |
| 3 | SSR tags в Layout, убрать CSR fetch из Header | −1 API call на page view | `Header.js`, `_app.js` |
| 4 | Проверить `CACHE_DRIVER=redis` на prod | Стабильность кэша | `.env`, `config/cache.php` |
| 5 | Алерт на php-fpm OOM / nginx 502 | Раннее обнаружение | server monitoring |

### 🟡 Приоритет 2 — средний срок (1–2 недели)

| # | Действие | Эффект |
|---|---|---|
| 6 | API-пагинация главной (`?page=&per_page=20`) | Меньше payload SSR |
| 7 | `fetchBackend()` + корректные 404/500 в SSR | Предсказуемое поведение при сбоях |
| 8 | Кэш `article/{id}` (TTL 300 с, invalidation в MoonShine) | Быстрее статьи |
| 9 | Отдельный php-fpm pool для admin | Изоляция от public |
| 10 | PM2 `instances: 2` + nginx upstream | Отказоустойчивость frontend |
| 11 | `Cache-Control` / ISR для статичных страниц (about, glossary index) | Меньше SSR |

### 🟢 Приоритет 3 — долгосрочно

| # | Действие |
|---|---|
| 12 | FULLTEXT / Meilisearch для search |
| 13 | CDN для `/storage/*` изображений |
| 14 | Миграция Next.js 14+ (App Router, `fetch` cache, streaming) |
| 15 | Read replica MySQL при росте трафика |
| 16 | Observability: Sentry, Laravel Telescope (staging), pm2-metrics |

---

## 5. Оценка поведения под типовыми сценариями

| Сценарий | Текущее поведение | Прогноз |
|---|---|---|
| 50 одновременных пользователей на главной | Очередь php-fpm (3 workers), 50+ SSR fetch `/api/page/` | TTFB 5–30+ с, возможны 504 |
| Вход редактора в MoonShine | Нагрузка на тот же php-fpm | Риск замедления public API |
| Поиск 10 пользователей одновременно | 10× `REGEXP_REPLACE` queries | DB CPU spike |
| Падение Redis | File cache fallback / cache miss storm | Деградация или OOM |
| Restart PM2 при деплое | Hard restart единственного инстанса | Кратковременный downtime |
| Краулер (100 URL/min) | SSR ×100 + rate limit 60/min | 429 от API, incomplete crawl |

*Цифры TTFB — оценочные, без load test не подтверждены.*

---

## 6. План нагрузочной верификации (после фиксов)

1. **Baseline:** `ab -n 1000 -c 10 https://marketis.by/` и `/api/page/`.
2. **После кэша:** повторить — ожидать снижение p95 latency API в 5–10×.
3. **Soak test:** 30 мин, 20 rps на главную — следить за RAM php-fpm и Node.
4. **Chaos:** `systemctl stop redis` — проверить, что сайт не падает полностью.
5. **Мониторинг:** `pm2 monit`, `php-fpm status`, `laravel.log`, nginx `upstream timed out`.

---

## 7. Связанные документы

| Документ | Связь |
|---|---|
| `backend/Doc/memory-exhausted-file-cache.md` | OOM php-fpm, MoonShine |
| `doc/pm2-restart.md` | Деплой, единственный процесс |
| `doc/refactoring.md` | TypeError, отсутствие кэша API |
| `doc/index-pagination.md` | 300 статей в SSR props |
| `doc/analys.md` | SEO-аудит, SSR/CSR паттерны |

---

## 8. Итог

Главные угрозы под нагрузкой — **не кодовая ошибка в одном месте**, а **архитектура**:

1. SSR без кэша → каждый просмотр бьёт в MySQL через php-fpm с **3 workers**.
2. **Двойные запросы** (SSR + Header CSR).
3. **Тяжёлые payload** (300 статей на главной).
4. **Общий пул** PHP для сайта и админки.
5. **Один процесс** Next.js.

Наибольший ROI дадут: **Redis-кэш hot API**, **fix TypeError**, **SSR tags вместо CSR**, **пагинация главной**. Это можно сделать без смены стека и заметно повысить устойчивость на текущем ~3 GB сервере.
