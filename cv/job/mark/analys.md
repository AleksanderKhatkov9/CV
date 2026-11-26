# SEO-аудит BZRMarketis (Laravel + Next.js)

Дата анализа: 13 июля 2026

Анализ выполнен **только по коду репозитория** — без замеров Core Web Vitals, без проверки live-сайта и nginx-конфигурации (в репозитории есть только `Dockerfile`, `docker-compose` не найден).

---

## Контекст проекта

| Параметр | Значение |
|---|---|
| Backend | Laravel (API: `/api/page`, `/api/article`, `/api/glossary`, `/api/company`) |
| Frontend | Next.js **12.1.0**, Pages Router |
| Рендеринг | **SSR** (`getServerSideProps` на всех основных страницах) |
| Домен (из конфига) | `marketis.by` |
| Аналитика | Google Tag + Yandex Metrika |

---

## 1. Техническое SEO

### SSR в Next.js — **Хорошо**

Все ключевые страницы используют `getServerSideProps`:

- `frontend/pages/index.js`
- `frontend/pages/[slug].js`
- `frontend/pages/topic/[slug].js`
- `frontend/pages/glossary/index.js`
- `frontend/pages/glossary/[slug].js`
- `frontend/pages/company/index.js`
- `frontend/pages/company/[slug].js`
- `frontend/pages/about.js`

Контент приходит с Laravel API на сервере — Googlebot получает HTML, а не пустую оболочку.

### Гидратация и дубли — **Средне**

- Есть два почти идентичных файла статей: `pages/[slug].js` и `pages/slug.js`. Второй обслуживает маршрут `/slug`, не дублирует динамические URL, но это legacy-код с риском расхождения.
- На страницах статей **дублируются meta-теги** — сначала реальные OG/Twitter, потом перезаписываются заглушкой:

```jsx
{/* ОТКЛЮЧАЕМ ПРЕВЬЮ */}
<meta property="og:image" content="/images/icon/empty.png" />
<meta name="twitter:image" content="/images/icon/empty.png" />
<meta name="twitter:card" content="summary" />
```

Файл: `frontend/pages/[slug].js` (аналогично в `slug.js`, `index.js`, `about.js`, `topic/[slug].js`).

### CSR и влияние на краулинг — **Средне / Плохо**

| Компонент | Проблема |
|---|---|
| `frontend/components/Layouts/Header.js` | Меню категорий грузится **клиентским** `fetch('/api/tags')` — ссылки на разделы могут отсутствовать в исходном HTML |
| `frontend/pages/index.js` | Пагинация **клиентская**, `postsPerPage = 5` — в DOM только 5 статей, остальные не видны боту без JS |
| `frontend/pages/topic/index.js` | Редирект через `useEffect` + `router.replace('/')` — для бота это не 301/308 |
| `frontend/pages/glossary/index.js` | Поиск терминов — чистый CSR |

### Canonical URL — **Плохо**

| Страница | Статус |
|---|---|
| Статьи (`[slug].js`) | **canonical отсутствует** |
| Главная (`index.js`) | **canonical отсутствует** |
| `company/[slug].js` | `http://` вместо `https://`, в URL подставляется `company.name` (может содержать HTML/кириллицу), а не slug |
| `glossary/[slug].js` | canonical строится из `window.location.hostname` на клиенте → в SSR будет пустым/некорректным |
| `topic/[slug].js` | canonical есть, но через `https://${currentUrl}` |
| `glossary/index.js` | canonical есть |
| `about.js` | canonical есть |

Пример проблемы в `company/[slug].js`:

```jsx
<link rel="canonical" href={`http://${currentUrl}/company/${company.name}`}/>
```

Пример проблемы в `glossary/[slug].js`:

```jsx
<link rel="canonical" href={`${currentUrl}/glossary/${currentTerm?.term || ""}`}/>
```

`currentUrl` берётся из `useState` + `window.location.hostname` — не работает при SSR.

### robots.txt — **Хорошо** (в dev), **неизвестно** (prod)

Файл `frontend/public/robots.txt`:

```
User-agent: *
Disallow:
```

Индексация разрешена. Есть `frontend/public/robots_prod.txt` с тем же содержимым — механизм переключения в коде не найден.

### Sitemap.xml — **Критично**

**Sitemap не найден** ни во frontend (`public/`), ни в Laravel routes.

### Редиректы — **Плохо**

- Нет `middleware.js` в Next.js
- `topic/index.js` — клиентский редирект вместо серверного
- Конфигурация nginx (www/non-www, trailing slash) в репозитории отсутствует

---

## 2. On-Page SEO

### Meta title / description / OG / Twitter — **Средне**

**Что есть:**

- Уникальные `<title>` и `description` на большинстве страниц
- OG и Twitter на статьях, главной, about, topic

**Проблемы:**

- OG/Twitter-изображения **намеренно отключены** заглушкой `empty.png`
- Относительные пути (`/images/icon/empty.png`) — соцсети требуют **абсолютные URL**
- Дублирующиеся `og:image` и `twitter:card` на одной странице
- Глобальный `robots: index, follow` в `_app.js` конфликтует с `noindex` на `/company`

Файл `frontend/pages/_app.js`:

```jsx
<meta name="robots" content="index, follow" />
```

Файл `frontend/pages/company/index.js`:

```jsx
<meta name="robots" content="noindex, nofollow" />
```

### Structured Data (JSON-LD) — **Критично**

**JSON-LD не найден** в проекте.

Рекомендуется добавить:

- `NewsArticle` / `Article` — на страницах статей
- `Organization` / `WebSite` — на главной
- `BreadcrumbList` — на внутренних страницах
- `DefinedTerm` — в глоссарии

### H1–H6 — **Средне / Плохо**

| Страница | Статус |
|---|---|
| Статья `[slug].js` | ✅ Один `<h1>` |
| Topic `[slug].js` | ✅ Один `<h1>` |
| Glossary | ✅ Один `<h1>` |
| About | ❌ **6 тегов `<h1>`** (номера 01–05 + заголовок «О нас») |
| Главная | ❌ **Нет `<h1>`** |
| Company detail | ❌ `<h2>` вместо `<h1>` |
| Company index | ❌ Нет `<h1>` |

### Alt-тексты — **Хорошо**

`next/image` с `alt` используется последовательно в:

- `frontend/pages/[slug].js`
- `frontend/components/List/Article.js`
- `frontend/components/Top/Top.js`
- `frontend/components/Sidebar/Sidebar.js`
- и др.

**Замечание:** в alt попадает сырой HTML из `post.title` — лучше использовать `decodeHtml()`.

### Внутренняя перелинковка — **Средне**

- Хлебные крошки есть на статьях, glossary, company
- Ссылки на статьи: `/{transliterated-title}-{id}` — читаемые URL
- Header-навигация клиентская — слабая перелинковка для ботов
- На главной видны только 5 из N статей (клиентская пагинация)

---

## 3. Производительность и Core Web Vitals

*Без live-замеров — оценка по коду.*

### LCP / INP / CLS — **Средне** (оценочно)

| Фактор | Оценка |
|---|---|
| `next/image` с `priority` на hero-статье | ✅ Помогает LCP |
| `layout="responsive"` (deprecated в Next 13+) | ⚠️ Устаревший API |
| Yandex webvisor + Google Tag `afterInteractive` | ⚠️ Влияет на INP |
| Отсутствие `viewport` meta | ❌ Критично для mobile |
| `fallback.jpg` в Article.js | ❌ **Файл не существует** в `public/` |

### Оптимизация изображений — **Хорошо**

`frontend/next.config.js`:

```js
images: {
  domains: ['marketis.by', 'www.marketis.by'],
},
```

**Замечание:** домены backend/storage для картинок могут не попадать в whitelist — стоит проверить.

### Lazy loading / code splitting — **Хорошо**

- Next.js делает code splitting автоматически
- `loading="lazy"` на company images

### Кэширование — **Неизвестно**

В коде Laravel/Next.js нет явных Cache-Control заголовков. Зависит от nginx — конфиг не в репозитории.

---

## 4. Архитектура и индексация

### JavaScript-рендеринг для Googlebot — **Хорошо** (контент), **Средне** (навигация)

Основной контент SSR. Навигация, пагинация и поиск — CSR.

### Mobile-first — **Плохо**

**`<meta name="viewport">` не найден** ни в `_app.js`, ни в `_document.js` (файл `_document.js` отсутствует).

Без viewport mobile SEO и CLS страдают критически.

Также отсутствует:

- `lang="ru"` на `<html>`
- `charset` в кастомном document

### Скорость индексации — **Плохо**

Без sitemap и с клиентской пагинацией на главной боту сложнее обнаружить все URL.

### Бесконечная прокрутка — **Хорошо**

Используется классическая пагинация (`react-paginate`), не infinite scroll.

---

## 5. Безопасность и Best Practices

| Пункт | Статус |
|---|---|
| HTTPS | **Неизвестно** (зависит от nginx). В коде canonical с `http://` на company |
| HSTS | **Неизвестно** |
| www / non-www | **Неизвестно** |
| Trailing slash | Next.js по умолчанию без slash — единообразие зависит от nginx |
| i18n SEO | **Нет** — сайт на русском, `hreflang` не используется (нормально для одноязычного) |
| `/company` index | `noindex, nofollow` — возможно осознанное решение |

---

## 6. Рекомендации по улучшению

### 🔴 Приоритет 1 — Критично

#### 1. Добавить `pages/_document.js` с базовой разметкой

```jsx
// frontend/pages/_document.js
import { Html, Head, Main, NextScript } from 'next/document';

export default function Document() {
  return (
    <Html lang="ru">
      <Head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
```

#### 2. Создать sitemap.xml

Вариант через Laravel:

```php
// backend/routes/web.php
Route::get('/sitemap.xml', [SitemapController::class, 'index']);
```

Генерировать URL статей, topic, glossary, company из БД.

#### 3. Canonical на всех индексируемых страницах

Единый helper:

```js
// frontend/utils/seo.js
export function canonicalUrl(path, host) {
  const base = process.env.NEXT_PUBLIC_SITE_URL || `https://${host}`;
  return `${base.replace(/\/$/, '')}${path}`;
}
```

#### 4. Исправить glossary canonical

Использовать `serverUrl` из `getServerSideProps`, не `window`:

```jsx
<link rel="canonical" href={canonicalUrl(`/glossary/${slug}`, serverUrl)} />
```

#### 5. Добавить `<h1>` на главную

Например: «Новости маркетинга и технологий».

---

### 🟡 Приоритет 2 — Quick wins

| # | Действие |
|---|---|
| 1 | Убрать дублирующие meta-теги OG/Twitter или удалить блок «ОТКЛЮЧАЕМ ПРЕВЬЮ», если превью нужны |
| 2 | JSON-LD `Article` на `[slug].js` |
| 3 | Серверный редирект `/topic` → `/` через `redirect` в `getServerSideProps` |
| 4 | Загрузить категории в Header через SSR (пробросить из layout) |
| 5 | Добавить `public/fallback.jpg` или заменить путь |
| 6 | На about: заменить `<h1 className="header_number">` на `<span>` или `<h2>` |
| 7 | Company detail: `<h1>` вместо `<h2>`, canonical с HTTPS и slug |
| 8 | Убрать глобальный `robots: index, follow` из `_app.js` — задавать на каждой странице |

**Пример JSON-LD для статьи:**

```jsx
<script
  type="application/ld+json"
  dangerouslySetInnerHTML={{
    __html: JSON.stringify({
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      headline: cleanTitle,
      datePublished: page.created_at,
      author: { "@type": "Person", name: page.author || "Marketis" },
      image: pageImage,
      publisher: {
        "@type": "Organization",
        name: "Marketis",
        logo: { "@type": "ImageObject", url: `${siteUrl}/favicon_marketis.svg` }
      }
    })
  }}
/>
```

**Пример серверного редиректа для `topic/index.js`:**

```js
export async function getServerSideProps() {
  return {
    redirect: {
      destination: '/',
      permanent: true,
    },
  };
}
```

---

### 🟢 Приоритет 3 — Долгосрочно

1. **Миграция на Next.js 14+** (App Router) с `generateMetadata` для типизированного SEO
2. **ISR/SSG** для статей и glossary — снизить TTFB и нагрузку на Laravel
3. **SSR-пагинация** на главной: `/page/2` с `getServerSideProps({ query: { page } })`
4. **Единый SEO-компонент** `<SeoHead title description canonical ogImage type />`
5. **Обновить `images.remotePatterns`** вместо deprecated `domains`
6. **Preconnect** к backend CDN/storage в `_document.js`

---

## Сводная таблица

| Раздел | Статус |
|---|---|
| SSR контента | Хорошо |
| Meta-теги | Средне |
| Canonical | Плохо |
| Sitemap | Критично |
| JSON-LD | Критично |
| Viewport / lang | Критично |
| H1-структура | Средне |
| Изображения | Хорошо |
| Внутренняя перелинковка | Средне |
| HTTPS/HSTS (из кода) | Неизвестно |

---

## Топ-5 проблем по приоритету

1. **Нет sitemap.xml** — боты не получают карту сайта
2. **Нет viewport и `lang="ru"`** — mobile SEO и доступность
3. **Нет JSON-LD** — упущенные rich results в поиске
4. **Сломанные/отсутствующие canonical** — риск дублей в индексе
5. **Клиентская пагинация на главной (5 постов)** — часть контента плохо индексируется

---

## Затронутые файлы

| Файл | Проблема |
|---|---|
| `frontend/pages/_app.js` | Глобальный robots, нет viewport |
| `frontend/pages/_document.js` | **Отсутствует** |
| `frontend/pages/index.js` | Нет h1, нет canonical, клиентская пагинация |
| `frontend/pages/[slug].js` | Нет canonical, дубли meta, OG отключён |
| `frontend/pages/slug.js` | Legacy-дубликат `[slug].js` |
| `frontend/pages/topic/index.js` | Клиентский редирект |
| `frontend/pages/topic/[slug].js` | OG отключён |
| `frontend/pages/glossary/[slug].js` | Сломанный canonical (CSR) |
| `frontend/pages/glossary/index.js` | CSR-поиск |
| `frontend/pages/company/index.js` | noindex (возможно намеренно) |
| `frontend/pages/company/[slug].js` | http canonical, h2 вместо h1 |
| `frontend/pages/about.js` | Множественные h1, OG отключён |
| `frontend/components/Layouts/Header.js` | CSR-навигация |
| `frontend/components/List/Article.js` | Отсутствует fallback.jpg |
| `frontend/public/robots.txt` | OK, но нет Sitemap-директивы |
| `frontend/next.config.js` | Устаревший `images.domains` |

---

## Связанные документы

- `doc/seo.md` — промпт для проведения SEO-аудита
- `doc/prompt.md` — промпт против галлюцинаций модели
