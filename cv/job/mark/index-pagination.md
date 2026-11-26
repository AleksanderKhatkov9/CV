# Анализ клиентской пагинации главной страницы (`frontend/pages/index.js`)

**Дата анализа:** 16 июля 2026 (актуализация после рефакторинга)  
**Методология:** статический разбор кода репозитория + `npm run build` (без проверки live-сайта).  
**Связанные документы:** `doc/analys.md`, `doc/report.md`, `doc/rep.md`.

---

## Резюме

На главной странице **одна точка клиентской пагинации** — компонент `Article.js`.

| Где | `postsPerPage` | Роль |
|---|---:|---|
| `frontend/pages/index.js` | — | Только SSR и передача `pages[]` в `<Article>` |
| `frontend/components/List/Article.js` | **20** | Фактическая пагинация, поиск, `ReactPaginate` |

**Уточнение к SEO-аудитам:** формулировки «`postsPerPage = 5`», «в DOM только 5 статей» в `doc/analys.md`, `doc/report.md`, `doc/rep.md` **устарели**. При SSR в HTML попадает **20 статей** (первая «страница» пагинации). Статьи 21–300 доступны только после клиентского переключения страницы.

---

## 1. Текущее состояние `index.js`

Файл: `frontend/pages/index.js`

### SSR-загрузка данных

`getServerSideProps` запрашивает `GET ${NEXT_PUBLIC_BACKEND_URL}/api/page/` и передаёт:

- `banners` — баннеры
- `pages` — до **300** активных статей (лимит на бэкенде)

Бэкенд: `backend/app/Http/Controllers/Backend/PageController.php`, метод `indexPage()` — `limit(300)`.

### Пагинация в `index.js`

**Отсутствует.** Страница делегирует список статей компоненту `Article`:

```jsx
<Article banners={banners} pages={pages} />
```

Паттерн совпадает с `frontend/pages/about.js`.

### Историческая проблема (исправлена)

Ранее в `index.js` была дублирующая логика с `postsPerPage = 5`, которая передавала в `<Article>` props (`posts`, `pageCount`, `onPageChange` и др.), **не принимаемые** компонентом. Это был мёртвый код — фактический рендер всегда шёл из `Article.js` с `postsPerPage = 20`. Код удалён; поведение сайта не изменилось.

---

## 2. Фактическая логика в `Article.js`

Файл: `frontend/components/List/Article.js`

```js
const Article = ({ categories = [], banners = [], pages = [] }) => {
  const [allPosts] = useState(pages);
  const [currentPage, setCurrentPage] = useState(0);
  const postsPerPage = 20;

  const postsToShow = isSearching ? searchResults : allPosts;
  const offset = currentPage * postsPerPage;
  const currentPosts = postsToShow.slice(offset, offset + postsPerPage);
  const pageCount = Math.ceil(postsToShow.length / postsPerPage);
```

- Поиск: `fetch` к `/api/search?s=...` внутри компонента
- Пагинация: `ReactPaginate` (строки 184–203)
- `ReactPaginate` рендерится **всегда** (условие `postsToShow.length > postsPerPage` закомментировано)

---

## 3. Схема потока данных (актуальная)

```
getServerSideProps (index.js)
        │
        ▼
   pages[] (до 300 записей)
        │
        ├──────────────────┬──────────────────┐
        ▼                  ▼                  ▼
     Top.js           Sidebar.js         Article.js
   filter vip=1      filter top=1      postsPerPage = 20
                                         slice → 20 постов
                                         ReactPaginate (CSR)
```

---

## 4. SSR и SEO

### Что попадает в исходный HTML

| Элемент | Кол-во в HTML | Комментарий |
|---|---:|---|
| `<article class="news-article">` в списке | **20** | `Article.js`, `currentPage = 0` |
| VIP-блок (`Top.js`) | до N | `pages.filter(vip === 1)` |
| TOP-блок (`Sidebar.js`) | до N | `pages.filter(top === 1)` |
| Статьи 21–300 в списке | **0** | Только после клика по пагинации (CSR) |

URL при переключении страниц **не меняется** (`/` для всех). Canonical: `https://marketis.by/`.

### Сравнение с другими страницами

| Страница | `postsPerPage` | Где | URL пагинации |
|---|---:|---|---|
| `/` (главная) | 20 | `Article.js` | Нет |
| `/about` | 20 | `Article.js` | Нет |
| `/topic/[slug]` | 6 | В странице | Нет |
| `/company` | 15 | В странице | Нет |

### Влияние на индексацию

| Аспект | Оценка | Комментарий |
|---|---|---|
| SSR первой страницы списка | Хорошо | 20 статей в HTML без JS |
| Индексация статей 21–300 с главной | Плохо | Нет `/page/2`, нет `rel="next"`/`rel="prev"` |
| Sitemap | Хорошо | URL статей попадают напрямую |
| Нагрузка SSR | Средне | Все 300 записей грузятся одним запросом |

---

## 5. Открытые проблемы

| # | Проблема | Критичность |
|---|---|---|
| 1 | `postsPerPage = 20` захардкожен в `Article.js`, нет общей константы | Низкая |
| 2 | Нет SSR-пагинации с отдельными URL (`/?page=2`) | Средняя (SEO) |
| 3 | API отдаёт все 300 записей без `?page=&per_page=` | Средняя (производительность) |
| 4 | `ReactPaginate` показывается даже при 1 странице | Низкая (UX) |
| 5 | Устаревшие формулировки в `analys.md`, `report.md`, `rep.md` | Средняя (документация) |
| 6 | Неиспользуемый импорт `useRouter` в `Article.js` | Низкая |

---

## 6. Рекомендации

### Сделано

- [x] Удалён мёртвый код пагинации из `index.js`
- [x] `index.js` приведён к паттерну `about.js`
- [x] Сборка проверена: `npm run build` — успешно

### Быстрые

1. Обновить `doc/analys.md`, `doc/report.md`, `doc/rep.md`: «5 постов» → «20 постов (`Article.js`)»
2. Вынести константу:

```js
// frontend/constants/pagination.js
export const HOME_POSTS_PER_PAGE = 20;
```

3. Вернуть условный рендер пагинации:

```jsx
{postsToShow.length > postsPerPage && (
  <ReactPaginate ... />
)}
```

### Среднесрочные (SEO)

4. SSR-пагинация: `/?page=2` + `rel="next"`/`rel="prev"` + canonical per page
5. API: `GET /api/page?page=1&per_page=20`

---

## 7. Итоговая таблица

| Вопрос | Ответ |
|---|---|
| Где `postsPerPage` на главной? | **`Article.js`, значение 20** |
| Есть ли пагинация в `index.js`? | **Нет** (только SSR + делегирование) |
| Сколько статей в SSR HTML списка? | **20** |
| Сколько статей грузит API? | До **300** |
| URL для страницы 2? | **Нет** |
| Сломает ли сайт текущая архитектура? | **Нет** — поведение стабильное, проверено сборкой |

---

## 8. Затронутые файлы

| Файл | Роль |
|---|---|
| `frontend/pages/index.js` | SSR, передача данных (без пагинации) |
| `frontend/components/List/Article.js` | Пагинация (`postsPerPage = 20`), поиск |
| `frontend/pages/about.js` | Эталон использования `Article` |
| `backend/.../PageController.php` | API `/api/page/`, limit 300 |
| `doc/analys.md` | ⚠️ Устарело: «5 постов» |
| `doc/report.md` | ⚠️ Устарело: «5 постов» |
| `doc/rep.md` | ⚠️ Устарело: «5 статей» |

---

*Для проверки SSR на продакшене: `curl -s https://marketis.by/ | grep -c 'news-article'`*
