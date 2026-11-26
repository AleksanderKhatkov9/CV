# Тестирование JSON-LD (Schema.org) — Marketis.by

Документ описывает, как проверить структурированные данные после внедрения JSON-LD на frontend (Next.js).

## Что реализовано


| Страница           | Файл                                | Типы Schema.org                  |
| ------------------ | ----------------------------------- | -------------------------------- |
| Все страницы       | `frontend/pages/_app.js`            | `WebSite`                        |
| Статья             | `frontend/pages/[slug].js`          | `NewsArticle`, `BreadcrumbList`  |
| Глоссарий (термин) | `frontend/pages/glossary/[slug].js` | `DefinedTerm`, `BreadcrumbList`  |
| Компания           | `frontend/pages/company/[slug].js`  | `Organization`, `BreadcrumbList` |


Вспомогательные модули:

- `frontend/utils/jsonLd.js` — сборка объектов Schema.org
- `frontend/components/JsonLd.js` — вывод `<script type="application/ld+json">`

JSON-LD отдаётся в **SSR HTML** (не отдельный API-эндпоинт Laravel).

---

## 1. Быстрая проверка через curl

### Главная — ожидается только `WebSite`

```bash
curl -sL "https://marketis.by/" \
  | grep -o '<script type="application/ld+json">[^<]*</script>'
```

Ожидаемый фрагмент:

```json
{
  "@context": "https://schema.org",
  "@type": "WebSite",
  "name": "Marketis.by",
  "url": "https://marketis.by/",
  "inLanguage": "ru-RU"
}
```

### Статья — `WebSite` + `@graph` (`NewsArticle`, `BreadcrumbList`)

```bash
curl -sL "https://marketis.by/biznes-forum-c-level-days-eksperty-razberut-strategii-dlya-it-i-b2b-sektora-249" \
  | grep -oE 'NewsArticle|BreadcrumbList|WebSite|@graph' \
  | sort | uniq -c
```

Ожидание:

```
1 @graph
1 BreadcrumbList
1 NewsArticle
1 WebSite
```

Полный вывод скриптов:

```bash
curl -sL "https://marketis.by/URL-СТАТЬИ" \
  | grep -o '<script type="application/ld+json">[^<]*</script>'
```

### Глоссарий — `DefinedTerm` + `BreadcrumbList`

```bash
# взять URL термина из sitemap
curl -sL "https://marketis.by/sitemap.xml" \
  | grep -oE 'https://marketis.by/glossary/[^<]+' \
  | head -1

curl -sL "https://marketis.by/glossary/konversiya-2" \
  | grep -oE 'DefinedTerm|BreadcrumbList|WebSite' \
  | sort | uniq -c
```

### Компания — `Organization` + `BreadcrumbList`

```bash
curl -sL "https://marketis.by/company/sanq-35" \
  | grep -oE 'Organization|BreadcrumbList|WebSite' \
  | sort | uniq -c
```

---

## 2. Проверка в браузере

1. Открыть страницу (статья / glossary / company).
2. ПКМ → **«Просмотр кода страницы»** (View Page Source), не Elements в DevTools.
3. Найти `application/ld+json`.

На статье должно быть **два** блока `<script>`:

1. глобальный `WebSite` из `_app.js`;
2. page-specific `@graph` с `NewsArticle` и `BreadcrumbList`.

---

## 3. Google Rich Results Test

Инструмент: [https://search.google.com/test/rich-results](https://search.google.com/test/rich-results)


| Что проверять | Что вставлять в поле URL                             |
| ------------- | ---------------------------------------------------- |
| Статья        | `https://marketis.by/…-249` (конкретный slug статьи) |
| Главная       | `https://marketis.by/`                               |
| Глоссарий     | `https://marketis.by/glossary/…`                     |
| Компания      | `https://marketis.by/company/…`                      |


Шаги:

1. Вкладка **URL**.
2. Вставить публичный URL → **Test URL**.
3. Дождаться отчёта.

Ожидание для статьи:

- обнаружены типы **Article** / **NewsArticle** и/или **BreadcrumbList**;
- критичных ошибок по обязательным полям нет.

Примечание: `WebSite` часто **не** отображается как отдельный rich result — это нормально. Тест сильнее заточен под Article, Product, FAQ и т.п.

Альтернатива: вкладка **Code** → вставить содержимое `<script type="application/ld+json">…</script>` из исходного HTML.

Дополнительно: [Schema Markup Validator](https://validator.schema.org/).

---

## 4. Тестирование через Postman

Postman проверяет **наличие** разметки в HTML, но не полноценную SEO-валидацию Google.

### Запрос

- Method: `GET`
- URL: страница сайта (см. таблицу выше)
- Header (опционально): `Accept: text/html`

### Проверка вручную

Body → поиск: `application/ld+json`, `NewsArticle`, `BreadcrumbList`.

### Автотесты (вкладка Tests)

Для **главной**:

```js
pm.test("Status 200", () => pm.response.to.have.status(200));
const html = pm.response.text();
pm.test("Has JSON-LD", () => pm.expect(html).to.include('type="application/ld+json"'));
pm.test("Has WebSite", () => pm.expect(html).to.include('"@type":"WebSite"'));
```

Для **статьи**:

```js
pm.test("Status 200", () => pm.response.to.have.status(200));
const html = pm.response.text();
pm.test("Has JSON-LD", () => pm.expect(html).to.include('type="application/ld+json"'));
pm.test("Has WebSite", () => pm.expect(html).to.include('"@type":"WebSite"'));
pm.test("Has NewsArticle", () => pm.expect(html).to.include('"@type":"NewsArticle"'));
pm.test("Has BreadcrumbList", () => pm.expect(html).to.include('"@type":"BreadcrumbList"'));
```

Для **glossary**:

```js
pm.test("Has DefinedTerm", () => pm.expect(pm.response.text()).to.include('"@type":"DefinedTerm"'));
pm.test("Has BreadcrumbList", () => pm.expect(pm.response.text()).to.include('"@type":"BreadcrumbList"'));
```

Для **company**:

```js
pm.test("Has Organization", () => pm.expect(pm.response.text()).to.include('"@type":"Organization"'));
pm.test("Has BreadcrumbList", () => pm.expect(pm.response.text()).to.include('"@type":"BreadcrumbList"'));
```

---

## 5. Локальная проверка (до деплоя)

```bash
cd /var/www/BZRMarketis/frontend
npm run build
npm start
# или: npm run dev
```

Далее те же curl / Postman / View Source на `http://localhost:3000/...`.

После правок на сервере нужен **rebuild + restart** PM2-процесса frontend, иначе прод отдаёт старый бандл.

---

## 6. Чеклист приёмки

- Главная: есть валидный JSON `WebSite`
- Статья: есть `NewsArticle` + `BreadcrumbList`, JSON парсится
- Glossary: есть `DefinedTerm` + `BreadcrumbList`
- Company: есть `Organization` + `BreadcrumbList`
- Разметка видна в **View Page Source** (SSR), не только после hydration
- Нет сырого HTML/`undefined` внутри JSON-LD
- UI страниц не изменился (крошки, контент, meta как раньше)
- Rich Results Test по URL статьи без критичных ошибок

---

## 7. Результат проверки на проде

### Повторная проверка — 20.07.2026

Метод: `curl -sL` + grep `application/ld+json` / типов Schema.org. Все URL → HTTP **200**.

| URL | HTTP | Найденные типы | Вердикт |
| --- | ---- | -------------- | ------- |
| [https://marketis.by/](https://marketis.by/) | 200 | `WebSite` | ✅ |
| [https://marketis.by/biznes-forum-c-level-days-eksperty-razberut-strategii-dlya-it-i-b2b-sektora-249](https://marketis.by/biznes-forum-c-level-days-eksperty-razberut-strategii-dlya-it-i-b2b-sektora-249) | 200 | `WebSite` + `@graph` (`NewsArticle`, `BreadcrumbList`) | ✅ |
| [https://marketis.by/glossary/konversiya-2](https://marketis.by/glossary/konversiya-2) | 200 | `WebSite` + `@graph` (`DefinedTerm`, `BreadcrumbList`) | ✅ |
| [https://marketis.by/company/sanq-35](https://marketis.by/company/sanq-35) | 200 | `WebSite` + `@graph` (`Organization`, `BreadcrumbList`) | ✅ |

**Итог 20.07.2026:** Schema.org JSON-LD на проде **работает**. Разметка отдаётся в SSR HTML (два `<script type="application/ld+json">` на внутренних страницах: глобальный `WebSite` + page-specific `@graph`).

Фрагменты, зафиксированные при проверке:

- Главная: `{"@type":"WebSite","name":"Marketis.by","url":"https://marketis.by/","inLanguage":"ru-RU"}`
- Статья: `NewsArticle` (headline, url, datePublished, author, publisher) + `BreadcrumbList` (Marketis.by → Ивенты → заголовок)
- Glossary: `DefinedTerm` (name, url, inDefinedTermSet) + `BreadcrumbList`
- Company: `Organization` (name, url, sameAs, logo, telephone, address) + `BreadcrumbList`

### Предыдущая проверка — 17.07.2026

Те же 4 URL, HTTP 200, те же типы — результат совпадает с повторной проверкой 20.07.

Известные замечания (не блокеры):

1. У части статей `description` может быть fallback («Новости маркетинга и технологий»), если в API нет `excerpt` — подтверждено на статье `-249` (20.07).
2. Поле `image` в `NewsArticle` появляется только при наличии абсолютного URL картинки — на статье `-249` `image` отсутствует.
3. В glossary `description` иногда содержит HTML-сущности вроде `&ndash;` — подтверждено на `konversiya-2` (20.07); желательно дополнительно нормализовать через `decodeHtml`.

---

## 8. Связанные документы

- `doc/analys.md` — SEO-аудит, раздел Structured Data
- `doc/reportSemanitic.md` — семантика и рекомендации по Schema.org
- `doc/report.md` — статус SEO-исправлений
- [Next.js: JSON-LD](https://nextjs.org/docs/app/guides/json-ld)

