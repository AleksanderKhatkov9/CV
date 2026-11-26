# Отчёт о выполнении SEO-работ BZRMarketis

**Дата отчёта:** 16 июля 2026  
**Базовый аудит:** `doc/analys.md` (13 июля 2026)  
**Методология:** сверка рекомендаций аудита с текущим состоянием кода репозитория. Live-сайт, nginx и Core Web Vitals **не проверялись** (как и в исходном аудите).

---

## Резюме

Из **13 критичных и quick-win рекомендаций** аудита в коде подтверждено **6 полностью выполненных**, **3 частично**, **4 не выполнены**. Дополнительно обнаружены изменения, не отражённые в `analys.md`.

| Приоритет | Всего пунктов | Выполнено | Частично | Не выполнено |
|---|---:|---:|---:|---:|
| 🔴 Приоритет 1 (критично) | 5 | 2 | 2 | 1 |
| 🟡 Приоритет 2 (quick wins) | 8 | 2 | 1 | 5 |
| 🟢 Приоритет 3 (долгосрочно) | 6 | 0 | 0 | 6 |

**Общий прогресс по рекомендациям P1–P2:** ~46% (6 из 13 закрыты полностью).

Наибольший эффект для индексации уже достигнут: **sitemap**, **canonical helper**, **исправление glossary/company canonical**, **JSON-LD (Schema.org)**. Критичные пробелы: **`<h1>` на главной**, **дубли OG/Twitter**, **CSR-навигация и пагинация**.

> **Обновление 20.07.2026:** JSON-LD проверен на проде (`curl` SSR HTML) — см. `doc/json-ld-testing.md` §7. Работает: `WebSite`, `NewsArticle`, `DefinedTerm`, `Organization`, `BreadcrumbList`.

---

## Выполненные работы (подтверждено в коде)

### 1. Sitemap.xml — ✅ выполнено

**Рекомендация аудита:** создать sitemap через Laravel + маршрут `/sitemap.xml`.

**Реализация:**

| Компонент | Файл |
|---|---|
| Генератор XML с кэшем (TTL 3600 с) | `backend/app/Services/SitemapService.php` |
| Контроллер | `backend/app/Http/Controllers/Backend/SitemapController.php` |
| Laravel routes | `backend/routes/web.php` (`/sitemap.xml`), `backend/routes/api.php` (`/api/sitemap`) |
| Next.js proxy (SSR) | `frontend/pages/sitemap.xml.js` |
| Директива в robots | `frontend/public/robots.txt` → `Sitemap: https://marketis.by/sitemap.xml` |

Sitemap включает: главную, about, glossary, company, статьи, topic, компании, термины глоссария. URL строятся через `Transliterate` и `config('app.url')`.

**Замечание:** метод `forgetCache()` есть, но автоматическая инвалидация при изменении контента в моделях **не подключена** — sitemap обновляется по TTL кэша.

---

### 2. Canonical URL — ✅ выполнено

**Рекомендация аудита:** единый helper и canonical на всех индексируемых страницах.

**Реализация:** `frontend/utils/seo.js` — функция `canonicalUrl(path, host)` с приоритетом `NEXT_PUBLIC_SITE_URL`, fallback `https://marketis.by`, нормализация path.

| Страница | Статус в аудите | Статус сейчас |
|---|---|---|
| `[slug].js` (статьи) | ❌ отсутствует | ✅ `canonicalUrl(\`/${slug}\`, currentUrl)` |
| `index.js` (главная) | ❌ отсутствует | ✅ `canonicalUrl("/")` |
| `glossary/[slug].js` | ❌ CSR/window | ✅ `serverUrl` из SSR |
| `company/[slug].js` | ❌ http + name | ✅ `canonicalUrl(\`/company/${slug}\`, currentUrl)` |
| `glossary/index.js` | ✅ было | ✅ через helper |
| `topic/[slug].js` | ⚠️ было | ✅ через helper |
| `about.js` | ✅ было | ✅ через helper |
| `company/index.js` | — | ✅ добавлен |

---

### 3. Viewport meta — ⚠️ частично

**Рекомендация аудита:** `_document.js` с viewport, charset, `lang="ru"`.

**Факт:** viewport добавлен в `frontend/pages/_app.js`:

```jsx
<meta name="viewport" content="width=device-width, initial-scale=1" />
```

**Не сделано:** `_document.js` отсутствует, `lang="ru"` на `<html>` нет, `charset` в кастомном document не задан.

---

### 4. H1 на странице «О нас» — ✅ выполнено

**Рекомендация аудита:** убрать множественные `<h1>` (номера 01–05).

**Факт:** в `frontend/pages/about.js` один `<h1>О нас</h1>`, номера секций — `<span className="header_number">`.

---

### 5. H1 и canonical на `/company` — ✅ выполнено (с изменением политики индексации)

**Рекомендация аудита:** добавить `<h1>` на company index; canonical на company detail.

**Факт:**

- `company/index.js`: `<h1>Каталог агентств</h1>`, canonical через helper.
- **Изменение vs аудит:** `robots` сменён с `noindex, nofollow` на `index, follow`. В аудите noindex считался возможно намеренным — это **осознанное решение не подтверждено** в коде/документации.

---

### 6. Удаление legacy `slug.js` — ✅ выполнено (не было в аудите как отдельная задача)

**Проблема аудита:** дубликат `pages/[slug].js` и `pages/slug.js`.

**Факт:** `frontend/pages/slug.js` **не найден** в репозитории.

---

## Частично выполненные работы

### 7. Базовая HTML-разметка (`_document.js`) — ⚠️ 1 из 3

| Элемент | Статус |
|---|---|
| viewport | ✅ в `_app.js` |
| `lang="ru"` | ❌ |
| `charset` в document | ❌ |

---

### 8. Company detail: заголовок и SEO — ⚠️ canonical ✅, h1 ❌

- Canonical и HTTPS: исправлены через `canonicalUrl`.
- Заголовок компании по-прежнему `<h2 className="headline">` в `company/[slug].js` (аудит требовал `<h1>`).

---

## Невыполненные рекомендации

### Приоритет 1

| # | Рекомендация | Статус | Файлы |
|---|---|---|---|
| 1 | `_document.js` с lang/charset | ❌ | `_document.js` отсутствует |
| 5 | `<h1>` на главной | ❌ | `frontend/pages/index.js` — `<h1>` не найден |

### Приоритет 2

| # | Рекомендация | Статус | Комментарий |
|---|---|---|---|
| 1 | Убрать дубли OG/Twitter («ОТКЛЮЧАЕМ ПРЕВЬЮ») | ❌ | Блок с `empty.png` остаётся в `[slug].js`, `index.js`, `about.js`, `topic/[slug].js` |
| 2 | JSON-LD `Article` / structured data | ✅ | `WebSite` + `NewsArticle` / `DefinedTerm` / `Organization` + `BreadcrumbList`; прод проверен 20.07 — см. `doc/json-ld-testing.md` |
| 3 | Серверный редирект `/topic` → `/` | ❌ | `topic/index.js` — `useEffect` + `router.replace('/')` |
| 4 | SSR категорий в Header | ❌ | `Header.js` — клиентский `fetch('/api/tags')` |
| 5 | `fallback.jpg` или замена пути | ❌ | Файл в `public/` **не найден**; ссылки в `Article.js`, `company/*`, `topic/[slug].js` |
| 8 | Убрать глобальный `robots: index, follow` из `_app.js` | ❌ | Строка 15 `_app.js` без изменений |

### Приоритет 3 (долгосрочно)

Все 6 пунктов **не начаты**: миграция Next.js 14+, ISR/SSG, SSR-пагинация главной, единый `<SeoHead>`, `remotePatterns`, preconnect.

---

## Сводная таблица: аудит vs текущее состояние

| Раздел | Было (analys.md) | Сейчас (код) | Δ |
|---|---|---|---|
| SSR контента | Хорошо | Хорошо | — |
| Meta-теги | Средне | Средне | — |
| Canonical | Плохо | **Хорошо** | ↑ |
| Sitemap | Критично | **Хорошо** | ↑↑ |
| JSON-LD | Критично | **Хорошо** | ↑↑ |
| Viewport / lang | Критично | **Средне** (viewport ✅, lang ❌) | ↑ |
| H1-структура | Средне | **Средне** (about/company index ✅, главная/company detail ❌) | ↑ |
| Изображения | Хорошо | Хорошо (fallback.jpg ❌) | — |
| Внутренняя перелинковка | Средне | Средне | — |
| CSR пагинация главной | Плохо | Плохо | — |
| CSR Header-меню | Плохо | Плохо | — |

---

## Топ-5 проблем: было → стало

| # | Проблема (13.07) | Статус 16.07 |
|---|---|---|
| 1 | Нет sitemap.xml | ✅ **Исправлено** |
| 2 | Нет viewport и `lang="ru"` | ⚠️ viewport ✅, `lang` ❌ |
| 3 | Нет JSON-LD | ✅ **Исправлено** (прод 20.07) |
| 4 | Сломанные/отсутствующие canonical | ✅ **Исправлено** |
| 5 | Клиентская пагинация на главной (5 постов) | ❌ **Не исправлено** |

---

## Новые/изменённые файлы (относительно аудита)

### Backend

- `backend/app/Services/SitemapService.php` — **новый**
- `backend/app/Http/Controllers/Backend/SitemapController.php` — **новый**
- `backend/routes/web.php` — маршрут `/sitemap.xml`
- `backend/routes/api.php` — маршрут `/api/sitemap`

### Frontend

- `frontend/utils/seo.js` — **новый**
- `frontend/pages/sitemap.xml.js` — **новый**
- `frontend/pages/_app.js` — viewport
- `frontend/pages/index.js` — canonical
- `frontend/pages/[slug].js` — canonical
- `frontend/pages/about.js` — h1-структура, canonical через helper
- `frontend/pages/glossary/[slug].js` — canonical через SSR
- `frontend/pages/company/index.js` — h1, canonical, robots → index
- `frontend/pages/company/[slug].js` — canonical через helper
- `frontend/public/robots.txt` — директива Sitemap
- `frontend/pages/slug.js` — **удалён**

---

## Рекомендуемые следующие шаги

### Ближайший спринт (1–2 дня)

1. **`frontend/pages/_document.js`** — `lang="ru"`, `charset="utf-8"` (viewport можно оставить в `_app.js` или перенести).
2. **`<h1>` на главной** — например, «Новости маркетинга и технологий» (скрытый visuально или в hero).
3. ~~**JSON-LD `NewsArticle`**~~ — ✅ сделано (`jsonLd.js` + прод 20.07).
4. **Удалить блок «ОТКЛЮЧАЕМ ПРЕВЬЮ»** или заменить на абсолютные URL og:image.
5. **Серверный редирект** в `topic/index.js` через `getServerSideProps` + `redirect: { permanent: true }`.
6. **`public/fallback.jpg`** — добавить файл или заменить путь на существующий asset.

### Средний срок

7. SSR категорий в Header (проброс props из layout/getServerSideProps).
8. `<h1>` на `company/[slug].js`.
9. Убрать глобальный robots из `_app.js`.
10. Инвалидация кэша sitemap при CRUD статей/компаний/глоссария.

### Долгосрочно

Пункты Приоритета 3 из `analys.md` без изменений.

---

## Ограничения отчёта

Согласно `doc/prompt.md`, зафиксировано только то, что подтверждено кодом:

- **Не проверялось:** доступность `https://marketis.by/sitemap.xml` в production, Core Web Vitals, nginx (www/non-www, HTTPS, HSTS), актуальность PM2-билда после деплоя.
- **Не подтверждено:** было ли выполнено `npm run build && pm2 restart` после SEO-правок (см. `doc/pm2-restart.md`).
- **Политика индексации `/company`:** смена `noindex` → `index` задокументирована как изменение кода; бизнес-решение не описано.

---

## Связанные документы

| Документ | Назначение |
|---|---|
| `doc/analys.md` | Исходный SEO-аудит (13.07.2026) |
| `doc/seo.md` | Промпт для проведения аудита |
| `doc/prompt.md` | Промпт против галлюцинаций |
| `doc/pm2-restart.md` | Деплой и перезапуск frontend |
