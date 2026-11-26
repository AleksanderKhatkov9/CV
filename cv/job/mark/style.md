# Стили BZRMarketis: анализ и целевая архитектура

**Дата:** 20 августа 2026  
**Область:** `frontend/styles/` + подключение в `frontend/pages/_app.js`  
**Методология:** статический разбор SCSS по репозиторию (без live-проверок в браузере).  
**Связанные документы:** `doc/adaptivity-styles-audit.md` (адаптив), `doc/prompt.md` (без выдуманных фактов).

---

## 1. Краткий вывод

Стили **начаты как дизайн-система** (`:root`-токены, разбиение по файлам), но **система не доведена**:

| Что есть | Что ломает систему |
|---|---|
| CSS-переменные в `:root` | Primary-шрифт `CustomFont` не существует |
| Отдельные файлы по зонам | Цвета бренда дублируются hex’ами вне токенов |
| Media в `tablet.scss` | Фиксированные `px`-сетки + слишком мелкий текст |
| `company.scss` относительно аккуратен | `globals` / `glossary` / `burger` без единых правил |

**Главное:** проблема не в отсутствии визуального языка, а в **несогласованном использовании** токенов, шрифтов и адаптивных паттернов.

---

## 2. Текущая архитектура стилей

### 2.1 Структура файлов

```
frontend/styles/
├── fonts.scss      # @font-face (LibertinusSerif, Montserrat)
├── globals.scss    # токены, layout, header/footer, news, hero, tables
├── tablet.scss     # media (импортируется из globals)
├── page.scss       # карточки «цифр» на страницах (импорт из globals)
├── burger.scss     # мобильное меню (отдельный import в _app.js)
├── glossary.scss   # глоссарий (отдельный import)
└── company.scss    # каталог / карточка компании (отдельный import)
```

### 2.2 Точка входа

`frontend/pages/_app.js` подключает:

1. `globals.scss` (внутри: `fonts` → контент → `tablet` → `page`)
2. `burger.scss`
3. `glossary.scss`
4. `company.scss`

Итог: **глобальный CSS на все страницы** (Pages Router, без CSS Modules / styled-components). Стили страниц глоссария и компаний грузятся всегда, даже на главной.

### 2.3 Объявленные токены (`:root` в `globals.scss`)

| Токен | Значение | Фактическое использование |
|---|---|---|
| `--header-bg` | `#084734` | Часто, но рядом те же цвета как hex |
| `--header-text` | `#ceedb2` | Да |
| `--highlight-bg` | `#cef17b` | Да |
| `--font-primary` | `'CustomFont', sans-serif` | **Ошибка:** семейства нет |
| `--font-secondary` | `'Montserrat', sans-serif` | Да |
| `--text-color` | `#333` | Частично |
| `--primary-color` | `#2c3e50` | Почти не используется |
| `--secondary-color` | `#3498db` | Кнопки / hover футера (чужой бренду) |
| `--accent-color` | `#e74c3c` | Фактически мёртвый |
| — | `#e7a70e` (hover) | **Нет токена**, хардкод по файлам |

### 2.4 Шрифты (`fonts.scss`)

В `/public/fonts/` есть файлы `LibertinusSerif-*.ttf` и `Montserrat-*.ttf`.

Подключение LibertinusSerif **с неверной картой весов**:

| Объявленный `font-weight` | Файл |
|---|---|
| 500 | `LibertinusSerif-Bold` |
| 700 | `LibertinusSerif-BoldItalic` |
| 800 | `LibertinusSerif-Regular` |
| 900 | `LibertinusSerif-SemiBold` |

Следствие: `font-weight: 800` в UI подтягивает Regular; Bold ведёт себя как Medium.

Дополнительно: только `.ttf` (woff2 закомментирован), нет `font-display`.

---

## 3. Анализ проблем

### 3.1 Критичные

| # | Проблема | Где | Влияние |
|---|---|---|---|
| 1 | `--font-primary: 'CustomFont'` | `globals.scss` | Брендовый шрифт не применяется, fallback `sans-serif` |
| 2 | Перепутаны `font-weight` ↔ файлы Libertinus | `fonts.scss` | Неверная типографика при 700/800 |
| 3 | `font-size: 10px` / `8px` на планшете | `tablet.scss` (≤988px, ≤700px) | Нечитаемость, ниже разумного минимума a11y |

### 3.2 Высокий приоритет

| # | Проблема | Где | Влияние |
|---|---|---|---|
| 4 | Фиксированные сетки (`415px 543px`, `814px`, `gap: 221px`) | `globals.scss` | Ломка между брейкпоинтами |
| 5 | `main-grid` остаётся 3 колонки в `px` до 500px | `tablet.scss` | Overflow на планшетах |
| 6 | Glossary: `repeat(3, 412px)` + карточки `300px` | `glossary.scss` | Overflow до media ≤500px |
| 7 | Цвета вне токенов (`#084734`, `#e7a70e`, `#CEF17B`) | все SCSS | Нет единой палитры для правок |
| 8 | Синий `--secondary-color` (#3498db) | кнопки / футер | Конфликт с зелёным брендом |

Подробный разбор overflow/адаптива: **`doc/adaptivity-styles-audit.md`**.

### 3.3 Средний приоритет

| # | Проблема | Где |
|---|---|---|
| 9 | Дубли блоков ≤988px и ≤500px | `tablet.scss` |
| 10 | `.nav-burger` объявлен многократно + одинаковые media 500/767/988 | `burger.scss` |
| 11 | Разрозненные breakpoints: 1246, 988, 800, 700, 500, 480, 767 | `tablet` + `burger` + `company` |
| 12 | Глобальный импорт glossary/company на все роуты | `_app.js` |
| 13 | Мёртвый/дублирующий CSS, опечатка `.mage`, конфликты в `.header_number` | `tablet` / `page` |
| 14 | Злоупотребление `!important` у размеров картинок | `tablet.scss` |

### 3.4 Что уже сделано хорошо

- Узнаваемая палитра header/logo (`#084734` / `#ceedb2` / `#cef17b`).
- `company.scss`: `minmax(0, 1fr)`, `overflow-wrap`, осмысленные media.
- `.table-container`: обёртка со scroll на узких экранах.
- Разделение «базовые / адаптив / страница» частично соблюдено.

---

## 4. Целевая архитектура стилей

Цель: **один источник правды** (токены) → **слои** → **страничные зоны без дублирования hex и media**.

### 4.1 Слои (рекомендуемый порядок)

```
1. tokens          цвета, шрифты, радиусы, spacing, z-index, breakpoints
2. fonts           только @font-face (+ font-display)
3. base            reset/body/container/typography defaults
4. layout          header, footer, grids (.main-grid, .container)
5. components      кнопки, карточки, pagination, search, burger, banners
6. pages           glossary, company, about-специфика
7. utilities       редкие helpers (visually-hidden и т.п.)
```

### 4.2 Предлагаемая структура каталога

```
frontend/styles/
├── _tokens.scss          # :root + SCSS-переменные брейкпоинтов
├── _fonts.scss
├── _base.scss
├── _layout.scss
├── _components/
│   ├── _buttons.scss
│   ├── _header.scss
│   ├── _footer.scss
│   ├── _burger.scss
│   ├── _cards.scss
│   ├── _pagination.scss
│   └── _tables.scss
├── _pages/
│   ├── _glossary.scss
│   └── _company.scss
├── _responsive.scss      # единая шкала media (или рядом с компонентами)
└── globals.scss          # только @import слоёв в правильном порядке
```

На переходный период допустимо оставить текущие имена файлов, но **сначала** вынести токены и починить шрифты.

### 4.3 Правила использования (контракт дизайн-системы)

1. **Цвета только из токенов.** Запрет новых hex в компонентах, кроме одноразовых исключений с комментарием `/* exception: … */`.
2. **Hover бренда** — отдельный токен, например `--color-hover: #e7a70e`.
3. **Типографика:** семейство + шкала размеров (`--fs-xs` … `--fs-xxl`), не сырые `8px`/`10px`.
4. **Сетки:** `fr` / `minmax(0, 1fr)` / `auto-fit`; фиксированные `px`-колонки — только для известных макетов desktop и только внутри `min-width`.
5. **Breakpoints — одна шкала** (согласовать с `adaptivity-styles-audit.md`):

   | Имя | Значение | Назначение |
   |---|---|---|
   | `sm` | 576px | мобильный |
   | `md` | 768px | планшет |
   | `lg` | 1024px | небольшой desktop |
   | `xl` | 1440px | широкий desktop |

   Текущие 988/800/700/500 постепенно свести к этой шкале.
6. **Mobile-first предпочтителен** для новых блоков; legacy `max-width` можно оставлять, но не плодить третий набор порогов.
7. **Страничные стили** (glossary/company) — либо lazy через динамический import страницы, либо оставить глобально, но без пересечения селекторов с главной.
8. **Имена классов:** BEM или единый префикс зоны (как уже в `company-single__*`); не смешивать `.header_cards` snake и `.header-top` kebab без причины.
9. **`!important`** — только для сброса инлайн-стилей из CMS (TinyMCE / Word `Mso*`), не для layout.
10. **Шрифты:** woff2 + `font-display: swap`; корректная карта weight → файл.

### 4.4 Целевые токены (черновик)

```scss
:root {
  /* Brand */
  --color-brand: #084734;
  --color-brand-soft: #ceedb2;
  --color-brand-accent: #cef17b;
  --color-hover: #e7a70e;
  --color-text: #333;
  --color-muted: #7f8c8d;
  --color-surface: #f9f9f9;
  --color-white: #fff;
  --color-border: #eaeaea;

  /* Legacy aliases (временно) */
  --header-bg: var(--color-brand);
  --header-text: var(--color-brand-soft);
  --highlight-bg: var(--color-brand-accent);
  --text-color: var(--color-text);
  --dark-gray: var(--color-muted);
  --white: var(--color-white);

  /* Typography */
  --font-primary: 'LibertinusSerif', Georgia, serif;
  --font-secondary: 'Montserrat', system-ui, sans-serif;
  --fs-xs: 0.75rem;   /* 12 */
  --fs-sm: 0.875rem;  /* 14 */
  --fs-md: 1rem;      /* 16 */
  --fs-lg: 1.25rem;   /* 20 */
  --fs-xl: 1.5rem;    /* 24 */
  --fs-2xl: 1.875rem; /* 30 */
  --fs-3xl: 2.5rem;   /* 40 */

  /* Layout */
  --container-max: 1440px;
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --space-1: 8px;
  --space-2: 16px;
  --space-3: 24px;
  --space-4: 40px;
}
```

Удалить или не использовать в UI: `--primary-color` (#2c3e50), `--secondary-color` (#3498db), `--accent-color` (#e74c3c) — либо заменить на brand-алиасы.

### 4.5 Карта шрифтов (исправление)

```scss
// LibertinusSerif
@include font-face('LibertinusSerif', 400, 'LibertinusSerif-Regular');
@include font-face('LibertinusSerif', 600, 'LibertinusSerif-SemiBold');
@include font-face('LibertinusSerif', 700, 'LibertinusSerif-Bold');
// Italic — отдельные faces при необходимости

// Montserrat — уже ближе к корректной карте (400–900)
```

И в `:root`:

```scss
--font-primary: 'LibertinusSerif', Georgia, serif;
```

---

## 5. Предложения по улучшению (по приоритету)

### P0 — исправить базу системы

1. Заменить `CustomFont` → `LibertinusSerif`.
2. Выровнять `font-weight` ↔ файлы.
3. Запретить размеры текста `< 14px` в контентных блоках; на планшете минимум `--fs-sm` / `--fs-md`.
4. Добавить `--color-hover` и заменить хардкод `#e7a70e`.

### P1 — layout и адаптив

5. `.main-grid`: desktop — `minmax(0, …) fr`; с `md` — 1–2 колонки, не сумма `px`.
6. `.latest-news`, `.menu gap`, logo: убрать жёсткие `814px` / `221px` / отрицательные margin.
7. Glossary grid: `repeat(auto-fit, minmax(240px, 1fr))`.
8. Event/banner images: `width: 100%`, `height: auto` (см. `adaptivity-styles-audit.md`).
9. Единая шкала breakpoints; схлопнуть дубли `tablet` / `burger`.

### P2 — архитектура и поддержка

10. Вынести `_tokens.scss`; в компонентах только `var(--…)`.
11. Разнести layout / components / pages (постепенный split текущих файлов).
12. Подключать `glossary.scss` / `company.scss` со страниц, а не из `_app.js` (если бандл критичен).
13. woff2 + `font-display: swap`.
14. Удалить закомментированный CSS и мёртвые селекторы (`.mage`, дубли `.header_number`).
15. Документировать в этом файле любые новые токены при добавлении.

### P3 — качество UX

16. Кнопки `.btn.primary` перевести на brand (убрать чужой blue).
17. Унифицировать hover/focus (включая `:focus-visible`) для ссылок меню и карточек.
18. Проверить контраст `--header-text` на `--header-bg` (визуально ок, зафиксировать в токенах).

---

## 6. Как писать новые стили (чеклист)

При добавлении блока:

- [ ] Цвета / шрифты / радиусы только через токены
- [ ] Нет фиксированной ширины колонки сетки в `px` без media `min-width`
- [ ] На `≤768px` блок читаем (текст ≥14px, картинки `max-width: 100%`)
- [ ] Класс назван в стиле зоны (`company-*`, `glossary-*`, или BEM)
- [ ] Стили лежат в правильном слое (component vs page)
- [ ] Не дублировать правило, уже существующее в `globals` / другом page-файле
- [ ] Без `!important`, кроме сброса CMS-инлайна

---

## 7. Порядок внедрения (практический)

| Этап | Действия | Риск |
|---|---|---|
| 1 | Шрифты + токен hover/brand aliases | Низкий |
| 2 | Типографика tablet (убрать 8/10px) | Низкий |
| 3 | Fluid grid main/glossary + картинки 100% | Средний (визуальные регрессии) |
| 4 | Схлопнуть breakpoints / дубли burger-tablet | Средний |
| 5 | Split файлов по слоям + page-imports | Средний (imports) |
| 6 | woff2, чистка dead CSS | Низкий |

После этапов 1–3 имеет смысл визуальный smoke: главная, статья, topic, glossary, company, about — desktop 1440 / 1024 / 768 / 375.

---

## 8. Итог

Текущая система стилей — **глобальный SCSS с зачатками токенов**. Чтобы она стала архитектурой, нужно:

1. **Починить источники правды** (шрифт, веса, палитра).  
2. **Запретить обход токенов** hex’ами и случайными breakpoints.  
3. **Перевести layout на fluid-паттерны**, уже удачно намеченные в `company.scss`.  
4. **Разделить слои** tokens → base → layout → components → pages.

Этот документ — опорный для рефакторинга стилей; детали overflow по экранам — в `doc/adaptivity-styles-audit.md`.
