# Семантический аудит BZRMarketis

**Дата:** 16 июля 2026  
**Охват:** анализ исходного кода (`frontend/`), без проверки live HTML  
**Ограничения:** отрендеренный HTML, W3C Validator, axe DevTools и Lighthouse не запускались — часть выводов помечена как «требует проверки на live».

---

## Сводка

| Уровень | Количество |
|---|---|
| Критичных проблем | **7** |
| Средних | **14** |
| Рекомендаций | **12** |

**Общая оценка:** Средне — базовые HTML5-элементы частично используются, но единообразие слабое, доступность и SEO-разметка требуют системной доработки.

---

## Чеклист

| Пункт | Статус |
|---|---|
| Один `<main>` на каждой странице | ❌ |
| Один `<h1>` на каждой странице | ❌ (главная) |
| Логичная иерархия h1–h6 | ❌ (главная) |
| `<header>`, `<footer>`, `<nav>` | ⚠️ |
| Хлебные крошки — `<nav>` + список | ❌ |
| Карточки контента — `<article>` | ⚠️ |
| Интерактив — `<button>`, не `<div onClick>` | ❌ |
| Выпадающие меню — `aria-expanded` | ❌ |
| Корректный `alt` у изображений | ⚠️ |
| Даты — `<time datetime>` | ✅ (статья) |
| Поиск — `<form>` + `<label>` | ⚠️ |
| JSON-LD | ❌ |
| Нет вложенных `<article>` | ❌ |
| Нет `<span>` вместо ссылок в навигации | ❌ |
| SSR отдаёт навигацию без JS | ❌ |

---

## 1. Landmarks (HTML5)

### Статус: Средне

| Страница | Элементы | Проблема |
|---|---|---|
| `index.js` | `<main>`, `<aside>`, `<header>`, `<footer>` | `<aside className="top">` оборачивает главный hero-блок (Top, Sidebar, баннеры) — семантически это основной контент, не боковая зона |
| `about.js` | `<header>`, `<footer>`, нет `<main>` | Контент в `<div className="container">` |
| `[slug].js` | `<main>`, `<header>`, `<footer>` | ✅ Корректно |
| `topic/[slug].js` | `<header>`, `<footer>`, нет `<main>` | Контент в `<div className="container">` |
| `company/index.js`, `company/[slug].js` | `<header>`, `<footer>`, нет `<main>` | Только `<div className="company-content">` |
| `glossary/index.js` | `<main>`, `<header>`, `<footer>` | ✅ Корректно |
| `glossary/[slug].js` | `<header>`, `<footer>`, нет `<main>` | Контент в `<div className="glossary-content">` |
| `Header.js` | `<header>` | Десктопное меню не в `<nav>`, только мобильное |
| `Layout.js` | `<footer>` глобально | Footer подключается в `_app.js` через Layout — ✅ |

### Проблема 1.1 — `<aside>` на главной для hero-зоны

| Поле | Значение |
|---|---|
| **Файл** | `frontend/pages/index.js` |
| **Строки** | 73–86 |
| **Проблема** | `<aside className="top">` содержит Top, Sidebar и баннеры — это не дополнительный контент, а верхняя часть основной страницы |
| **Влияние** | Скринридеры могут воспринимать главный контент как «боковой»; landmarks путают структуру |
| **Приоритет** | Высокий |

**Исправление:**
```jsx
<section className="top" aria-label="Главные материалы">
  <div className="container main-grid">
    <Top pages={pages} />
    <aside className="events-widget" aria-label="Популярные материалы">
      <Sidebar pages={pages} />
    </aside>
    ...
  </div>
</section>
```

### Проблема 1.2 — отсутствие `<main>` на 6 из 8 типов страниц

| Поле | Значение |
|---|---|
| **Файлы** | `about.js`, `topic/[slug].js`, `company/index.js`, `company/[slug].js`, `glossary/[slug].js` |
| **Проблема** | Уникальный контент не обёрнут в `<main>` |
| **Влияние** | SEO, навигация скринридеров (skip-to-content, landmarks) |
| **Приоритет** | Критично |

---

## 2. Заголовки (H1–H6)

### Статус: Плохо (главная), Хорошо (остальные)

| Страница | h1 | Иерархия | Статус |
|---|---|---|---|
| Главная `index.js` | **Отсутствует** | `h3` (Top, Sidebar) → `h2` (список) — пропуск h1 и h2 | ❌ |
| Статья `[slug].js` | Заголовок статьи | h1 → контент CMS (h2–h6) | ✅ / ⚠️ CMS |
| Раздел `topic/[slug].js` | Название категории | h1 → h2 (карточки) | ✅ |
| О нас `about.js` | «О нас» | h1 → h2 → h3 → h2 | ✅ |
| Глоссарий | «Маркетинговый глоссарий» | h1 → h2 (буквы) | ✅ |
| Термин | Название термина | h1 → контент CMS | ✅ / ⚠️ CMS |
| Каталог | «Каталог агентств» | h1 → h2 | ✅ |
| Карточка агентства | Название компании | h1 | ✅ |

### Проблема 2.1 — нет `<h1>` на главной

| Поле | Значение |
|---|---|
| **Файл** | `frontend/pages/index.js` |
| **Строки** | 48–106 |
| **Проблема** | На главной нет ни одного `<h1>` |
| **Влияние** | SEO, доступность — страница без явной темы |
| **Приоритет** | Критично |

**Исправление:**
```jsx
<h1 className="visually-hidden">
  Маркетинг в Беларуси: кейсы, аналитика и интервью — Marketis.by
</h1>
```
Или видимый заголовок в hero-секции.

### Проблема 2.2 — `h3` в Top/Sidebar без предшествующего h1/h2

| Поле | Значение |
|---|---|
| **Файлы** | `Top.js` (83), `Sidebar.js` (108) |
| **Проблема** | Заголовки карточек — `<h3>`, на главной нет h1/h2 выше |
| **Влияние** | Нарушение иерархии для скринридеров и SEO |
| **Приоритет** | Высокий |

### Проблема 2.3 — CMS-контент может ломать иерархию

| Поле | Значение |
|---|---|
| **Файл** | `frontend/lib/parseContent.js` |
| **Строки** | 49–52 |
| **Проблема** | `parseContent` обрабатывает только таблицы; заголовки h1–h6 из CMS не нормализуются |
| **Влияние** | Возможны дублирующие h1 или пропуски уровней в теле статьи/термина |
| **Приоритет** | Средний (требует проверки контента CMS на live) |

---

## 3. Навигация и хлебные крошки

### Статус: Плохо

### Проблема 3.1 — крошки как `<div>` + `&gt;`, не `<nav>` + `<ol>`

| Поле | Значение |
|---|---|
| **Файлы** | `[slug].js` (62–73), `about.js` (50–55), `company/index.js` (133–138), `company/[slug].js` (30–40), `glossary/index.js` (82–87), `glossary/[slug].js` (32–42) |
| **Проблема** | Крошки — `<div>` с текстом `>`, не семантическая навигация |
| **Влияние** | SEO, скринридеры, BreadcrumbList в Schema.org |
| **Приоритет** | Высокий |

**Было** (`[slug].js`):
```jsx
<div style={{ fontSize: "14px", color: "#7f8c8d" }}>
  <Link href="/"><span className="link-menu">{currentUrl}</span></Link> &gt; ...
</div>
```

**Стало:**
```jsx
<nav aria-label="Хлебные крошки">
  <ol className="breadcrumbs">
    <li><Link href="/"><a>Главная</a></Link></li>
    <li><Link href={`/topic/...`}><a>{tagTitle}</a></Link></li>
    <li aria-current="page">{cleanTitle}</li>
  </ol>
</nav>
```

### Проблема 3.2 — `Link` → `<span>` вместо `<a>`

| Поле | Значение |
|---|---|
| **Файлы** | `[slug].js` (64), `about.js` (52), `company/index.js` (135), `glossary/index.js` (84) |
| **Проблема** | Ссылка «Главная» рендерится как `<span>`, не `<a>` |
| **Влияние** | Скринридеры не распознают ссылку; Tab-навигация |
| **Приоритет** | Высокий |

### Проблема 3.3 — десктопное меню без `<nav>`

| Поле | Значение |
|---|---|
| **Файл** | `Header.js` |
| **Строки** | 109–120 |
| **Проблема** | Десктопное меню в `<div className="menu">`, `<nav>` только в мобильной версии (130) |
| **Влияние** | Landmarks, доступность |
| **Приоритет** | Средний |

### Проблема 3.4 — категории грузятся клиентским `fetch`

| Поле | Значение |
|---|---|
| **Файл** | `Header.js` |
| **Строки** | 43–67, 83–95 |
| **Проблема** | `useEffect` + `fetch('/api/tags')` — в SSR-HTML меню «Разделы» пустое |
| **Влияние** | Краулинг без JS, SEO, боты не видят разделы |
| **Приоритет** | Критично |

**Исправление:** передавать категории через `getServerSideProps` / `_app.js` или SSR в Header.

### Проблема 3.5 — невалидная разметка мобильного меню

| Поле | Значение |
|---|---|
| **Файл** | `Header.js` |
| **Строки** | 131–145 |
| **Проблема** | `<span>` и вложенный `<ul>` прямо внутри `<ul className="header__list">` — нарушение HTML (допустимы только `<li>`) |
| **Влияние** | Валидация HTML, предсказуемость для assistive tech |
| **Приоритет** | Критично |

---

## 4. Списки и группировка контента

### Статус: Средне

| Место | Статус | Комментарий |
|---|---|---|
| Карточки статей (`Article.js`) | ✅ | `<section>` + `<article>` + `<h2>` |
| Теги (`Tage.js`) | ⚠️ | `<article>` для тега — спорно; лучше `<ul>/<li>` |
| Соцсети в Footer | ✅ | `<ul>/<li>` |
| Ссылки в Footer (Глоссарий, Каталог) | ⚠️ | В `<div className="logo">`, не в списке навигации |
| Глоссарий — карточки терминов | ⚠️ | `<div>` + `<ul>/<li>` внутри `Link`, не `<article>` |
| Алфавит глоссария | ✅ | `<h2 id="letter-X">` для якорей |
| Пагинация (`ReactPaginate`) | ⚠️ | Рендерит `<ul>/<li>/<a>` — ок; `aria-label` для `<nav>` нет |

### Проблема 4.1 — вложенные `<article>`

| Поле | Значение |
|---|---|
| **Файлы** | `company/index.js` (188, 216–223), `company/[slug].js` (43, 159) |
| **Проблема** | `<article>` компании содержит вложенные `<article className="article-card">` для тегов |
| **Влияние** | Скринридеры объявляют вложенные «статьи»; путаница в структуре |
| **Приоритет** | Высокий |

**Исправление:** теги — `<ul className="tag-list"><li><span className="btn">...</span></li></ul>`.

### Проблема 4.2 — Top/Sidebar без `<article>`

| Поле | Значение |
|---|---|
| **Файлы** | `Top.js`, `Sidebar.js` |
| **Проблема** | Карточки в `<div>`, не `<article>` |
| **Влияние** | Менее явная структура для assistive tech |
| **Приоритет** | Низкий |

---

## 5. Интерактивные элементы

### Статус: Плохо

| Место | Проблема | Приоритет |
|---|---|---|
| `Header.js:111` | `<span onClick>` для «Разделы ▾» | Критично |
| `Header.js:122` | `<div onClick>` для бургера | Критично |
| `Header.js` | Нет `aria-expanded`, `aria-controls` | Высокий |
| `Header.js` | Нет фокус-ловушки в мобильном меню | Средний |
| `Article.js` | Поиск — `<form>` + `<button type="submit">` | ✅ |
| `glossary/index.js` | Поиск — только `<input>`, без `<form>` и `<label>` | Средний |
| `company/index.js` | `<select>` без `<label htmlFor>` | Средний |

**Исправление для Header:**
```jsx
<button
  type="button"
  aria-expanded={submenuOpenDesktop}
  aria-controls="desktop-categories-menu"
  aria-haspopup="true"
  onClick={toggleSubmenuDesktop}
>
  Разделы ▾
</button>

<button
  type="button"
  className="nav-burger"
  aria-label="Открыть меню"
  aria-expanded={menuOpen}
  aria-controls="mobile-menu"
  onClick={toggleMenu}
>
  <span className="visually-hidden">Меню</span>
  ...
</button>
```

---

## 6. Изображения и медиа

### Статус: Средне

| Место | alt | Статус |
|---|---|---|
| Обложки статей | Заголовок статьи | ✅ |
| Баннеры (`Banner.js`) | `banner.title \|\| "Изображение баннера"` | ✅ |
| `Footer.js:26` | `alt="Vector"` (Instagram) | ❌ |
| `Footer.js:38` | `alt="Twitter"` (Telegram) | ❌ |
| `Banner2.js:39` | `alt="Vector"` (Instagram) | ❌ |
| `Banner2.js:42` | `alt="Telegram"` | ✅ |
| `Sidebar.js:98` | `alt="Нет изображения"` | ⚠️ (лучше описать контекст) |

### Проблема 6.1 — неверные alt у соцсетей

| Поле | Значение |
|---|---|
| **Файл** | `Footer.js` |
| **Строки** | 24–41 |
| **Проблема** | Instagram — `alt="Vector"`, Telegram — `alt="Twitter"` |
| **Влияние** | Скринридеры озвучивают неверную сеть |
| **Приоритет** | Средний |

**Исправление:**
```jsx
alt="Marketis.by в Instagram"
alt="Marketis.by в Telegram"
```

---

## 7. Время, авторство, метаданные

### Статус: Средне

| Элемент | Статус |
|---|---|
| `<time datetime>` на статье | ✅ `[slug].js:97` |
| Формат ISO 8601 | ⚠️ Зависит от API (`page.created_at`) — требует проверки на live |
| Автор | ❌ `<span className="article-author">`, не `<address>` / `rel="author"` |
| Теги статьи | ⚠️ Ссылки через `Tage.js` — ок, но без `<nav aria-label="Теги">` |
| JSON-LD | ❌ Полностью отсутствует |

### Проблема 7.1 — нет Schema.org / JSON-LD

| Поле | Значение |
|---|---|
| **Файлы** | Все страницы |
| **Проблема** | Нет `application/ld+json` |
| **Влияние** | Rich snippets, крошки в SERP, карточки статей |
| **Приоритет** | Высокий |

**Рекомендуемые типы:**
- `WebSite` + `SearchAction` — главная
- `NewsArticle` / `Article` — `[slug].js`
- `BreadcrumbList` — все страницы с крошками
- `DefinedTerm` — `glossary/[slug].js`
- `Organization` / `LocalBusiness` — `company/[slug].js`

---

## 8. Формы и поиск

### Статус: Средне

| Форма | `<form>` | `<label>` | `type="search"` | `aria-live` |
|---|---|---|---|---|
| Главная / About (`Article.js`) | ✅ | ⚠️ только `aria-label` | ❌ `type="text"` | ❌ |
| Глоссарий (`glossary/index.js`) | ❌ | ❌ | ❌ | ❌ |

### Проблема 8.1 — поиск в глоссарии без семантической формы

| Поле | Значение |
|---|---|
| **Файл** | `glossary/index.js` |
| **Строки** | 100–108 |
| **Проблема** | Одиночный `<input>` без `<form>`, `<label>`, кнопки submit |
| **Влияние** | Доступность, предсказуемое поведение Enter |
| **Приоритет** | Средний |

**Исправление:**
```jsx
<form role="search" onSubmit={(e) => e.preventDefault()}>
  <label htmlFor="glossary-search" className="visually-hidden">
    Поиск термина
  </label>
  <input
    id="glossary-search"
    type="search"
    name="search"
    value={query}
    onChange={(e) => setQuery(e.target.value)}
    placeholder="Введите термин..."
  />
</form>
```

---

## 9. Доступность (ARIA)

### Статус: Плохо

| ARIA-паттерн | Статус |
|---|---|
| `aria-expanded` / `aria-controls` (меню) | ❌ |
| `aria-label` для `<nav>` | ❌ |
| `aria-current="page"` (активный пункт) | ❌ |
| `aria-label` на поиске | ✅ (`Article.js`) |
| Фокус-ловушка мобильного меню | ❌ |
| `role="alert"` / `aria-live` (ошибки) | ❌ |

**Замечание:** без live-проверки контраст и порядок Tab оценить по коду нельзя.

---

## 10. Контент из CMS

### Статус: Средне

| Источник | Метод | Риск |
|---|---|---|
| Статьи | `parseContent(page.content)` | Заголовки из CMS не нормализуются |
| Термины | `parseContent(currentTerm.description)` | То же |
| Компании | `dangerouslySetInnerHTML` | Произвольный HTML без санитизации |
| Разделы | `dangerouslySetInnerHTML` для `tag.name` | То же |
| Описания карточек | `dangerouslySetInnerHTML` + strip tags | Относительно безопасно |

`parseContent.js` обрабатывает только `<table>`, `<td>`, `<th>`. Нет:
- понижения уровня h1 из CMS до h2
- `rel="noopener"` на внешних ссылках
- обёртки `<blockquote>` / `<cite>`

**Приоритет:** Средний (зависит от контента в CMS).

---

## 11. Единообразие между страницами

### Статус: Плохо

| Паттерн | Единообразие |
|---|---|
| `<main>` | ❌ Только `index.js`, `[slug].js`, `glossary/index.js` |
| Крошки | ❌ Разные варианты: `div`, `span`, иногда `<a>` |
| `<section className="latest-news">` | ✅ Article, topic |
| Footer | ✅ Через `Layout.js` на всех страницах |
| Header | ✅ На каждой странице вручную |
| SSR навигация | ❌ Категории только после гидратации |

---

## Рекомендации по приоритету

### Quick wins (1–2 дня)

1. Добавить `<h1>` на главную (видимый или visually-hidden).
2. Обернуть контент в `<main>` на `about`, `topic`, `company`, `glossary/[slug]`.
3. Заменить крошки на `<nav aria-label="Хлебные крошки"><ol>...</ol></nav>` — вынести в компонент `Breadcrumbs`.
4. Исправить `alt` в `Footer.js` и `Banner2.js`.
5. Заменить `<span onClick>` / `<div onClick>` на `<button>` в `Header.js`.
6. Убрать вложенные `<article>` для тегов в company-страницах.
7. В крошках использовать `<Link><a>...</a></Link>`, не `<span>`.

### Средний приоритет

1. SSR категорий в Header (пропсы из `getServerSideProps`).
2. Обернуть десктопное меню в `<nav aria-label="Основная навигация">`.
3. Добавить `aria-expanded`, `aria-controls` для выпадающих меню.
4. Исправить невалидный `<ul>` в мобильном меню (`<li>` для всех пунктов).
5. Перенести Sidebar в `<aside>`, hero — в `<section>`.
6. Поиск в глоссарии — `<form>` + `<label>`.
7. `<label htmlFor>` для фильтров в `company/index.js`.
8. Нормализация заголовков в `parseContent` (h1→h2, h2→h3 и т.д.).
9. Автор статьи: `<span rel="author">` или `<address>`.

### Долгосрочно

1. JSON-LD: `WebSite`, `Article`, `BreadcrumbList`, `DefinedTerm`, `Organization`.
2. Общий layout-компонент с `<main>`, крошками и landmarks.
3. Санитизация и нормализация HTML из CMS (внешние ссылки, заголовки, таблицы).
4. Фокус-ловушка и Escape для мобильного меню.
5. Live-проверка: W3C Validator, axe DevTools, Lighthouse Accessibility.

---

## Проверки на live (рекомендуется)

```bash
# W3C Validator
https://validator.w3.org/nu/?doc=https://marketis.by/

# Lighthouse (Accessibility)
npx lighthouse https://marketis.by --only-categories=accessibility

# axe DevTools — вручную в Chrome
```

---

## Итог

Проект частично следует HTML5-семантике: `<header>`, `<footer>`, `<article>` на карточках, `<time>` на статьях, форма поиска на главной. Критичные пробелы:

1. **Нет h1 на главной** и нарушена иерархия заголовков.
2. **`<main>` отсутствует** на большинстве страниц.
3. **Навигация «Разделы» не в SSR** — боты не видят меню.
4. **Крошки и интерактив** не соответствуют WCAG.
5. **JSON-LD отсутствует** полностью.
