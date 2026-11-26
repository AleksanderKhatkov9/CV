# Отчёт: «Новости не найдены» и ошибки в laravel.log

**Дата анализа:** 20 июля 2026  
**Статус сайта на момент анализа:** работает (PM2 `marketis.by` — online)  
**Код не изменялся** — только разбор логов и архитектуры.

---

## 1. Краткий вердикт

| Гипотеза | Вердикт |
|----------|---------|
| `MoonShineNotFoundException` в `laravel.log` — причина пустых новостей | **Нет.** Это шум от сканера уязвимостей по `/admin/...` |
| Реальная причина симптома «Новости не найдены» | **Да.** SSR Next.js не смог распарсить ответ `/api/page/` как JSON → `catch` → `pages: []` |
| PM2 «чинит» пустые новости | **Частично.** Перезапускает только crash Node; пустая страница при живом процессе — без рестарта |

**Главный вывод:** записи MoonShine в логе, на которые указывали при разборе, **не связаны** с падением ленты новостей. Подтверждённый механизм пустой главной — ошибки SSR в логах PM2.

---

## 2. Симптом

На Next.js (главная / списки) отображается текст **«Новости не найдены»**.

Источник UI: `frontend/components/List/Article.js` — сообщение показывается, когда массив `pages` пуст.

Данные для главной приходят из `getServerSideProps` в `frontend/pages/index.js`:

1. `fetch(`${NEXT_PUBLIC_BACKEND_URL}/api/page/`)`
2. при успехе → `pages: data.pages || []`
3. при любой ошибке → `pages: []`, **HTTP 200** (страница «живая», контента нет)

Это уже зафиксировано в `doc/loading.md` (§2.4) как антипаттерн деградации.

---

## 3. Что показали логи

### 3.1. `backend/storage/logs/laravel.log` (то, на что смотрели)

Исключение:

```text
MoonShine\Exceptions\MoonShineNotFoundException
← oops404() ← moonshine.php Route::fallback
```

| Дата (Laravel UTC) | Кол-во |
|--------------------|--------|
| 2026-07-16 ~20:40–20:41 | 4 |
| 2026-07-17 ~20:56–21:01 | 4 |
| 2026-07-20 02:47:22–02:47:50 | **5** |
| **Всего в текущем логе** | **13** |

Laravel **не пишет** URL, IP и User-Agent в этих записях — только стектрейс.

### 3.2. Сопоставление с nginx (`/var/log/nginx/marketis.by_access.log`)

Часовой пояс nginx: **+0300**. Laravel: **UTC**.  
`2026-07-20 02:47 UTC` = `2026-07-20 05:47 +0300`.

| Параметр | Значение |
|----------|----------|
| IP | `172.202.30.177` |
| Провайдер | **AS8075 Microsoft Corporation** (Azure), Des Moines, US |
| User-Agent | пустой (`"-"`) |
| Запросов с IP за сессию | **138** |
| Из них под `/admin/...` | **5** (именно они → MoonShine ERROR) |
| Остальные | `/wp-admin/...`, `/wp-content/...`, `shell.php`, `alfa-rex.php` и т.п. → короткий 404 (27 байт) |

Примеры URL, попавших в MoonShine (ответ ~7150 байт — HTML 404 админки):

- `/admin/uploads/lv.php`
- `/admin/uploads/media.php`
- `/admin/fckeditor/editor/filemanager/alfanew.php`
- `/admin/editor/engine.php`
- `/admin/function.php`

**Тип клиента:** не Googlebot/Yandex, а **массовый сканер webshell / WordPress-бэкдоров**.  
Все ответы — **404**. Компрометации по этим запросам в логах нет.

### 3.3. PM2 — где видна реальная проблема ленты

Процесс: `marketis.by` (`npm run start` → Next на порту 3000).

| Метрика (на момент анализа) | Значение |
|-----------------------------|----------|
| status | online |
| restarts (с 17.07) | 33 |
| unstable restarts | 0 |
| uptime | ~2 дня |
| error log | `/root/.pm2/logs/marketis.by-error.log` (~21 MB, ~256k строк) |

Счётчики в error-логе:

| Сообщение | Кол-во (примерно) | Смысл |
|-----------|-------------------|--------|
| `SSR Error: SyntaxError: Unexpected token < in JSON at position 0` | **~12 003** | API вернул **HTML**, а не JSON → `response.json()` падает → пустые `pages` |
| `SSR Error: TypeError: fetch failed` | **~373** | сеть / backend недоступен → тот же `catch` |
| `Failed to fetch categories: Error: HTTP 429` | **~3 065** | rate limit API (60 req/min на IP) — бьёт клиентские/SSR запросы категорий |
| Всего строк с `SSR Error` | **~12 376** | |

Цепочка для «Нет новостей»:

```text
Next SSR → GET /api/page/
       ↓
ответ не JSON (HTML: 502/429/ошибка nginx/php)
       ↓
SyntaxError: Unexpected token <
       ↓
catch в index.js → pages: []
       ↓
Article.js → «Новости не найдены»
```

PM2 при этом **не обязан** перезапускать процесс: Node жив, отдаёт 200 с пустым списком.

---

## 4. Разделение двух разных проблем

```text
┌─────────────────────────────────────────────────────────────┐
│ A. Сканер Azure → /admin/*.php → MoonShine 404 → laravel.log │
│    Влияние на ленту новостей: НЕТ                            │
│    Риск: шум в логах, лишняя нагрузка PHP на /admin          │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│ B. SSR Next → /api/page/ → HTML/сеть → empty pages           │
│    Влияние на ленту: ДА («Новости не найдены»)               │
│    Видно в: pm2 error log, НЕ в MoonShine-стектрейсе         │
└─────────────────────────────────────────────────────────────┘
```

Путаница возникла из‑за того, что обе темы смотрели через один файл `laravel.log`, где за 20.07 доминируют только MoonShine-записи.

---

## 5. Архитектурный контекст (без правок кода)

| Компонент | Факт |
|-----------|------|
| Frontend | Next.js 12, SSR, PM2 1 инстанс |
| Backend | Laravel + MoonShine (`/admin`), API `/api/page/` |
| Env | `NEXT_PUBLIC_BACKEND_URL=https://marketis.by` |
| Rate limit | 60 req/min на IP (`RouteServiceProvider`) — SSR и браузеры с одного IP сервера конкурируют |
| Деградация | ошибка API → пустая страница 200 (см. `doc/loading.md`) |
| Админка | prefix `/admin`; неизвестный путь → `oops404()` → ERROR в production-логе |

Связанные документы: `doc/loading.md`, `doc/pm2-restart.md`, `backend/Doc/memory-exhausted-file-cache.md`.

---

## 6. Что **не** является доказанной причиной

- Падение БД / отсутствие статей `active=1` — на момент анализа сайт отдаёт контент; в `laravel.log` нет ошибок `PageController` / `/api/page`.
- Успешный взлом через сканер — все probe-запросы 404.
- Сами по себе 5 MoonShine-исключений в 02:47 UTC — слишком мало и не на публичном API ленты.

---

## 7. Рекомендации (только план, код не менялся)

### Приоритет P0 — диагностика следующего инцидента

1. Смотреть **`pm2 logs marketis.by --err`**, а не только `laravel.log`.
2. При «нет новостей» сразу проверить:  
   `curl -i https://marketis.by/api/page/` (код, `Content-Type`, начало тела).
3. Сверить время симптома с всплеском `SSR Error` / `429` / `fetch failed`.

### Приоритет P1 — снизить ложные ERROR от сканеров

4. Не логировать `MoonShineNotFoundException` как `production.ERROR` (или отдавать тихий 404 без exception report).
5. На nginx: ранний `return 404` / deny для `/admin/*.php`, `/wp-admin`, известных webshell-путей — не гонять их через Laravel/MoonShine.
6. Опционально: fail2ban / блок IP после N probe на `/admin/*.php`.

### Приоритет P2 — устойчивость ленты (когда будет задача на код)

7. В SSR: проверять `response.ok` и `Content-Type` до `json()`; не маскировать сбой пустым 200.
8. Кэш `/api/page/` (Redis) + stale fallback при сбое API.
9. Whitelist IP сервера Next из rate limit (или отдельный лимит для internal SSR).
10. Мониторинг: алерт на рост `SSR Error` в PM2 и на HTTP ≠ 200 у `/api/page/`.

---

## 8. Итоговая таблица

| Вопрос | Ответ |
|--------|--------|
| Кто стучался в админку 20.07 ~05:47 MSK? | Сканер с `172.202.30.177` (Microsoft Azure), UA пустой |
| Что он искал? | PHP-шеллы / WordPress-бэкдоры |
| Попал ли в админку? | Нет, везде 404 |
| Почему это в laravel.log? | Пути `/admin/...` → fallback MoonShine → `oops404()` |
| Почему «Нет новостей»? | SSR получил не-JSON (или сеть упала) → пустой `pages` |
| Где это видно? | `/root/.pm2/logs/marketis.by-error.log` (`Unexpected token <`, `fetch failed`, `HTTP 429`) |
| Помог ли PM2? | Да, при crash Node; при «тихой» пустой странице — нет |

---

## 9. Источники

| Источник | Роль в анализе |
|----------|----------------|
| `backend/storage/logs/laravel.log` | MoonShineNotFoundException |
| `/var/log/nginx/marketis.by_access.log` | IP, URL, UA, время скана |
| `/root/.pm2/logs/marketis.by-error.log` | SSR / 429 / fetch failed |
| `pm2 show marketis.by` | статус, restarts |
| ipinfo.io | атрибуция IP → AS8075 Microsoft |
| `frontend/pages/index.js`, `Article.js` | механизм пустой ленты |
| `doc/loading.md` | уже описанная деградация API |
