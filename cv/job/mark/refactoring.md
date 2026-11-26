# Анализ рефакторинга и ошибок BZRMarketis

**Дата анализа:** 16 июля 2026  
**Методология:** статический разбор кода (`frontend/`, `backend/`), анализ `backend/storage/logs/laravel.log`, `npm run lint`, сверка с `doc/analys.md`, `doc/report.md`, `doc/reportSemanitic.md`, `doc/index-pagination.md`.  
**Ограничения:** live-сайт, nginx, pm2-логи и Core Web Vitals **не проверялись**.

---

## Резюме

| Категория | Критичных | Средних | Рекомендаций |
|---|---:|---:|---:|
| Ошибки в `laravel.log` | 1 (системная) | 0 | — |
| Backend (API, типизация, дубли) | 2 | 5 | 4 |
| Frontend (архитектура, DRY, UX) | 1 | 8 | 6 |
| Инфраструктура / память (MoonShine) | 0 | 1 (закрыто) | 2 |
| SEO / семантика (остатки) | 2 | 6 | — |

**Главный вывод:** единственная повторяющаяся ошибка в production-логе — **TypeError в API company/glossary** из-за несовместимости типов маршрута и контроллера. Остальные проблемы — технический долг: дублирование кода, CSR там, где нужен SSR, отсутствие единых утилит и компонентов.

---

## 1. Ошибки в логах

**Источник:** `backend/storage/logs/laravel.log` (123 строки, **3 записи** `production.ERROR`, все одного типа).

### 1.1 TypeError: `int` vs `string` в CompanyController и GlossaryController

| Дата | Контроллер | Сообщение |
|---|---|---|
| 2026-07-15 08:53:59 | `GlossaryController::showGlossary()` | Argument #1 (`$termId`) must be of type **int**, **string** given |
| 2026-07-16 05:10:36 | `CompanyController::showCompany()` | Argument #1 (`$companyId`) must be of type **int**, **string** given |
| 2026-07-16 07:19:07 | `CompanyController::showCompany()` | то же |

#### Причина

1. Маршруты в `backend/routes/api.php` передают сегмент URL как **строку** (так работает Laravel):

```php
Route::get('/slug/{term}', 'showGlossary');   // glossary
Route::get('/slug/{company}', 'showCompany');  // company
```

2. Контроллеры объявляют **строгую** типизацию `int`:

```php
// CompanyController.php:41
public function showCompany(int $companyId): JsonResponse

// GlossaryController.php:142
public function showGlossary(int $termId): JsonResponse
```

3. PHP 8.1 + `declare(strict_types=1)` (или strict mode) **не приводит** строку `"42"` к `int` автоматически → `TypeError` до выполнения логики контроллера.

4. Frontend извлекает ID из slug и передаёт его в API:

```js
// company/[slug].js, glossary/[slug].js и др.
const id = slug.split("-").pop();
fetch(`${backendUrl}/api/company/slug/${id}`);
```

Даже при корректном числовом ID (`"123"`) ошибка воспроизводится из-за типа параметра, а не из-за «неправильного slug».

#### Влияние

- SSR-страницы `/company/[slug]` и `/glossary/[slug]` могут получать **500** от API вместо данных.
- Ошибка попадает в `laravel.log`, пользователь видит «Компания не найдена» / пустой термин.
- При росте трафика — шум в логах, лишняя нагрузка на обработку исключений.

#### Решение (рекомендуется)

**Вариант A — минимальный фикс (1–2 строки на контроллер):**

```php
public function showCompany(string $company): JsonResponse
{
    if (!ctype_digit($company)) {
        return response()->json(['message' => 'Company not found'], 404);
    }
    $companyId = (int) $company;
    // ... остальная логика с $companyId
}
```

Аналогично для `showGlossary(string $term)`.

**Вариант B — привести API к REST-соглашению (предпочтительно при рефакторинге):**

```php
// routes/api.php
Route::get('/{id}', 'showCompany')->where('id', '[0-9]+');
Route::get('/{id}', 'showGlossary')->where('id', '[0-9]+');
```

Убрать misleading-путь `/slug/{id}` — параметр всегда числовой ID, не slug.

**Вариант C — настоящий slug-based lookup:**

Если в будущем URL будет `/company/agency-name` без ID в конце — добавить поле `slug` в модели и искать по slug, а не по ID.

#### Дополнительные улучшения контроллеров

| Проблема | Файл | Решение |
|---|---|---|
| `Validator` для уже типизированного int — избыточен | `CompanyController`, `GlossaryController` | Убрать Validator, использовать `whereNumber` / `ctype_digit` |
| `->get()` вместо `->first()` | `showCompany`, `showGlossary` | `->first()` + 404 если null |
| `showCompany` не проверяет пустой результат | `CompanyController:56` | Вернуть 404, если компания не найдена или `active != 1` |
| Несогласованный формат ответа | company возвращает `{ companies: [...] }`, glossary — массив | Унифицировать контракт API |

---

### 1.2 Исторические ошибки памяти (MoonShine) — закрыто, но контролировать

Документировано в `backend/Doc/memory-exhausted-file-cache.md`. В коде применены меры:

- `config/moonshine.php`: `'cache' => env('CACHE_DRIVER', 'redis')`
- `PageResource::query()` — select без `content`/`description` для списка
- `PageTagsResource`, `PageTagsFormPage` — лёгкие связи

**Рекомендация:** периодически проверять `laravel.log` на `Allowed memory size exhausted` и `FileStore.php`. При появлении — искать новые `BelongsTo` без `valuesQuery(select(...))`.

---

## 2. Backend: рефакторинг

### 2.1 Дублирование маппинга в GlossaryController

`indexGlossary()` и `searchGlossary()` содержат **идентичный** блок `map()` (~25 строк).

**Решение:** вынести в private-метод или DTO:

```php
private function mapTermCategories(Collection $termCategories): Collection
{
    return $termCategories->map(fn ($tc) => [ /* ... */ ]);
}
```

### 2.2 Мёртвый / misplaced файл SlugController

`backend/app/Http/Controllers/Backend/Company/SlugController.php`:

- лежит в папке `Company/`, но namespace `App\Http\Controllers\Backend`
- дублирует `Backend/SlugController.php`
- **не подключён** в `routes/api.php`

**Решение:** удалить файл или переместить в правильный namespace; оставить один `SlugController`.

### 2.3 PageController — технический долг

| Проблема | Решение |
|---|---|
| Закомментированный код (строки 29–41) | Удалить |
| `Category::all()` без фильтра active | `Category::where('active', 1)->get()` или select нужных полей |
| `DB::table` вместо Eloquent | Перейти на `Page` model + scope `active()` для единообразия |
| Нет кэширования `/api/page/` | Cache::remember на 60–300 с; инвалидация при сохранении Page в MoonShine |
| `limit(300)` без пагинации на API | Добавить `?page=` и `per_page` для будущей SSR-пагинации главной |

### 2.4 Несогласованность именования API

| Текущее | Проблема |
|---|---|
| `/api/slug/{id}` | SlugController — на самом деле tag/topic по ID |
| `/api/company/slug/{id}` | «slug» в URL, но параметр — числовой ID |
| `/api/article/{id}` | OK |
| `/api/glossary/slug/{term}` | «term» — ID |

**Решение:** единая схема `/api/{resource}/{id}` + опционально `/api/{resource}/by-slug/{slug}` при появлении slug в БД.

### 2.5 Отсутствие Form Request / единой обработки ошибок

Контроллеры смешивают `Validator::make`, `$request->validate()` и ручные проверки.

**Решение:** Form Request классы + `app/Exceptions/Handler.php` с JSON-форматом для API (`{ "message": "...", "errors": {} }`).

---

## 3. Frontend: рефакторинг

### 3.1 Дублирование `slug.split("-").pop()`

Один и тот же паттерн в **4 файлах**:

- `pages/[slug].js`
- `pages/topic/[slug].js`
- `pages/company/[slug].js`
- `pages/glossary/[slug].js`

**Решение:** утилита `frontend/utils/slug.js`:

```js
export function extractIdFromSlug(slug) {
  const id = slug?.split("-").pop();
  return /^\d+$/.test(id) ? id : null;
}
```

Использовать везде; при `null` — `notFound: true` в `getServerSideProps`.

### 3.2 Дублирование transliterate

- Полноценная версия: `frontend/utils/transliterate.js` (с белорусскими буквами, strip HTML)
- Урезанная копия inline в `Header.js` (строки 18–27)

**Решение:** импортировать `transliterate` из utils в Header; удалить локальную копию.

### 3.3 CSR вместо SSR (SEO и надёжность)

| Компонент | Проблема | Решение |
|---|---|---|
| `Header.js` | Категории через `fetch('/api/tags')` на клиенте | Загружать tags в `_app.js` / Layout через `getServerSideProps` wrapper или передавать из каждой страницы |
| `Article.js` | Пагинация и поиск — CSR (`doc/index-pagination.md`) | SSR-пагинация `/page/2` или увеличить `POSTS_PER_PAGE` + `<link rel="next">` |
| `topic/index.js` | Клиентский `router.replace('/')` | `getServerSideProps` с `redirect: { destination: '/', permanent: true }` |

### 3.4 Обработка ошибок SSR — неконсистентна

| Файл | Поведение при ошибке API |
|---|---|
| `glossary/[slug].js` | ✅ проверяет `response.ok`, возвращает пустой массив |
| `company/[slug].js` | ❌ не проверяет `res.ok`, парсит JSON всегда |
| `index.js`, `about.js` | ⚠️ `console.error` + пустые props (страница без контента, HTTP 200) |

**Решение:** общий helper `fetchBackend(path, options)`:

```js
export async function fetchBackend(path) {
  const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}${path}`);
  if (!res.ok) throw new Error(`API ${path}: ${res.status}`);
  return res.json();
}
```

В `getServerSideProps` при ошибке — `notFound: true` или `redirect` на `/500`.

### 3.5 Отсутствует `public/fallback.jpg`

Используется в:

- `Article.js:99`
- `company/[slug].js:48`
- и др.

Файл **не найден** в `frontend/public/`. Next/Image отдаст 404 на placeholder.

**Решение:** добавить `public/fallback.jpg` или заменить на существующий `/images/icon/empty.png`.

### 3.6 Дублирующие meta-теги OG/Twitter

В `[slug].js` (и других страницах) сначала задаётся реальное `og:image`, затем блок «ОТКЛЮЧАЕМ ПРЕВЬЮ» перезаписывает его на `empty.png`:

```jsx
{pageImage && <meta property="og:image" content={pageImage} />}
{/* ... */}
<meta property="og:image" content="/images/icon/empty.png" />
```

**Решение:** удалить блок «ОТКЛЮЧАЕМ ПРЕВЬЮ» или вынести в env-флаг `NEXT_PUBLIC_DISABLE_OG_IMAGE`.

### 3.7 ESLint-предупреждения (14 шт.)

`npm run lint` — только warnings `passHref is missing` на Link+`<a>` (Next.js 12 pattern).

**Решение:** при миграции на Next.js 13+ убрать вложенные `<a>`; сейчас — добавить `passHref` или `legacyBehavior`.

### 3.8 Устаревший стек

| Зависимость | Версия | Риск |
|---|---|---|
| Next.js | 12.1.0 | Нет App Router, deprecated `layout="responsive"` |
| React | 17.0.2 | Нет concurrent features |
| `images.domains` | deprecated | Заменить на `remotePatterns` |

**Долгосрочно:** миграция Next 14+ (см. `doc/analys.md`, приоритет 3).

### 3.9 `_document.js` — неполный

Создан с `lang="ru"`, но без `<meta charSet="utf-8" />` в `<Head>`. Viewport в `_app.js` — допустимо, но charset лучше в `_document.js`.

### 3.10 Глобальный `robots: index, follow` в `_app.js`

Конфликтует со страницами, где нужен `noindex` (например, `topic/index.js`). Браузеры/боты могут взять последний meta — поведение неоднозначно.

**Решение:** убрать robots из `_app.js`, задавать на каждой странице явно.

---

## 4. Архитектурные улучшения

### 4.1 Единый SEO-компонент

Повторяющийся блок `<Head>` на каждой странице (title, description, canonical, og, twitter).

**Решение:**

```jsx
// components/SeoHead.js
<SeoHead title="..." description="..." canonical="/path" ogImage="..." robots="index,follow" />
```

### 4.2 Единый компонент хлебных крошек

Сейчас — copy-paste `<div>` + `<Link>` + `<span>` на 6+ страницах, без `<nav aria-label="Breadcrumb">`.

**Решение:** `components/Breadcrumbs.js` с JSON-LD `BreadcrumbList`.

### 4.3 API-слой на frontend

Все страницы напрямую вызывают `fetch(`${NEXT_PUBLIC_BACKEND_URL}/api/...`)`.

**Решение:** `lib/api.js` с методами `getPage()`, `getCompany(id)`, `getGlossaryTerm(id)` — проще тестировать и менять контракт.

### 4.4 Инвалидация sitemap-кэша

`SitemapService` кэширует XML на 3600 с, но `forgetCache()` не вызывается из MoonShine при изменении контента.

**Решение:** Observer на `Page`, `Company`, `GlossaryTerm` → `SitemapService::forgetCache()`.

---

## 5. Сводная таблица приоритетов

| # | Проблема | Приоритет | Сложность | Файлы |
|---|---|---|---|---|
| 1 | TypeError int/string в company/glossary API | 🔴 Критично | Низкая | `CompanyController.php`, `GlossaryController.php`, `api.php` |
| 2 | `company/[slug].js` не проверяет HTTP-статус | 🔴 Критично | Низкая | `company/[slug].js` |
| 3 | Отсутствует `fallback.jpg` | 🟡 Средне | Низкая | `public/`, `Article.js` |
| 4 | Дубли OG meta (превью отключены) | 🟡 Средне | Низкая | `[slug].js`, `index.js`, `about.js` |
| 5 | CSR-навигация в Header | 🟡 Средне | Средняя | `Header.js`, `_app.js` |
| 6 | Дубли `extractIdFromSlug`, transliterate | 🟡 Средне | Низкая | `utils/`, 4 page files, `Header.js` |
| 7 | Клиентский редирект `/topic` | 🟡 Средне | Низкая | `topic/index.js` |
| 8 | CSR-пагинация главной (статьи 21–300) | 🟡 Средне | Средняя | `Article.js`, `PageController.php` |
| 9 | Мёртвый `Company/SlugController.php` | 🟢 Низкий | Низкая | удалить файл |
| 10 | GlossaryController DRY | 🟢 Низкий | Низкая | `GlossaryController.php` |
| 11 | JSON-LD, `<h1>` на главной | 🟡 Средне | Средняя | см. `doc/report.md` |
| 12 | Миграция Next.js 13+ | 🟢 Долгосрочно | Высокая | весь frontend |

---

## 6. План исправлений (пошагово)

### Этап 1 — Hotfix (1–2 часа)

1. Исправить типы в `showCompany` / `showGlossary` (строка → cast int + валидация).
2. Добавить `response.ok` в `company/[slug].js`.
3. Добавить `public/fallback.jpg` или заменить путь.
4. Создать `utils/slug.js` → `extractIdFromSlug`.

### Этап 2 — Стабилизация API (0.5–1 день)

1. Унифицировать формат ответов company/glossary.
2. Заменить `->get()` на `->first()` + 404.
3. Удалить `Company/SlugController.php`.
4. Refactor map в GlossaryController.

### Этап 3 — Frontend UX/SEO (2–3 дня)

1. SSR tags в Header.
2. Серверный редирект `/topic`.
3. Компонент `SeoHead`, убрать дубли OG.
4. `lib/api.js` + единый error handling в GSSP.

### Этап 4 — Масштабирование (1–2 недели)

1. SSR-пагинация главной (`doc/index-pagination.md`, вариант B).
2. JSON-LD + Breadcrumbs (`doc/reportSemanitic.md`).
3. Sitemap cache invalidation.
4. План миграции Next.js 14+.

---

## 7. Проверка после исправлений

```bash
# Backend — убедиться, что API отвечает 200
curl -s -o /dev/null -w "%{http_code}" https://marketis.by/api/company/slug/1
curl -s -o /dev/null -w "%{http_code}" https://marketis.by/api/glossary/slug/1

# Лог — не должно быть новых TypeError
tail -f backend/storage/logs/laravel.log

# Frontend
cd frontend && npm run lint && npm run build
```

---

## 8. Связанные документы

| Документ | Содержание |
|---|---|
| `doc/analys.md` | SEO-аудит (13 июля 2026) |
| `doc/report.md` | Статус выполнения SEO-рекомендаций |
| `doc/reportSemanitic.md` | Семантика и a11y |
| `doc/index-pagination.md` | Клиентская пагинация главной |
| `backend/Doc/memory-exhausted-file-cache.md` | OOM в MoonShine |
| `doc/prompt.md` | Методология (без галлюцинаций) |

---

## 9. Ограничения данного анализа

Следующее **не проверялось** и требует отдельной проверки на сервере:

- nginx access/error logs (`/var/log/nginx/`)
- pm2 logs (`doc/pm2-restart.md`)
- Redis/PHP-FPM состояние в runtime
- Реальный HTML после SSR (Validator, Lighthouse)
- Дублирование проекта `BZRMarketisSite` (упоминается в memory-exhausted doc)

При необходимости — дополнить этот документ результатами live-проверки.
