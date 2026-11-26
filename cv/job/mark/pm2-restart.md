# Перезапуск Next.js + PM2 (marketis.by)

Документация для деплоя и перезапуска фронтенда **BZRMarketis** после изменений в коде.

## Текущая схема на сервере

| Параметр | Значение |
|---|---|
| Проект | `/var/www/BZRMarketis/frontend` |
| PM2-процесс | `marketis` |
| Команда | `npm run start` → `next start -p 3000` |
| Порт | `3000` |
| Домен | `https://marketis.by` |
| Env | `.env.local` (в т.ч. `NEXT_PUBLIC_SITE_URL`) |

Рядом крутится другой сайт: PM2 `marketis.tech`, каталог `/var/www/BZRMarketisSite/frontend`. Это не этот репозиторий.

Конфиги ecosystem (справочно):

- `frontend/ecosystem.prod.config.js` — prod (`marketis`)
- `frontend/ecosystem.dev.config.js` — dev (`marketis-dev`)

Фактический процесс в PM2 называется **`marketis`**. Имя задано в `frontend/ecosystem.prod.config.js` (`next start -p 3000`).

---

## Когда нужен rebuild

| Изменение | Нужен `next build`? | Достаточно `pm2 restart`? |
|---|---|---|
| Страницы, компоненты, `utils/`, стили | **Да** | Нет |
| Только `.env.local` | Да (для `NEXT_PUBLIC_*`) + restart с env | Нет |
| Только nginx / без кода | Нет | — |

`pm2 restart` **не подхватывает** новый код Pages Router, пока не пересобран `.next`.

---

## Стандартный деплой (после правок кода)

Выполнять на сервере от пользователя с доступом к PM2 (обычно `root`):

```bash
cd /var/www/BZRMarketis/frontend

# 1. Зависимости (если менялся package.json)
npm install

# 2. Production-сборка Next.js
npm run build

# 3. Перезапуск процесса
pm2 restart marketis
npm run build && pm2 restart marketis

# 4. Проверка
pm2 status
pm2 logs marketis --lines 50
```

Если меняли переменные окружения и PM2 их кэширует:

```bash
pm2 restart marketis --update-env
```

Сохранить список процессов (после смены состава apps):

```bash
pm2 save
```

---

## Только перезапуск (без сборки)

Если код **не** менялся, а процесс упал / нужно поднять снова:

```bash
pm2 restart marketis
# или
pm2 reload marketis
```

`reload` — мягкий рестарт (меньше downtime); для одного fork-инстанса эффект почти как `restart`.

---

## Первый запуск / восстановление из ecosystem

Если процесса нет в `pm2 list`, имя берётся из `ecosystem.prod.config.js` (`marketis`):

```bash
cd /var/www/BZRMarketis/frontend
npm run build
pm2 start ecosystem.prod.config.js
pm2 save
```

---

## Dev-режим (локальная разработка на сервере)

Не использовать на проде одновременно с `marketis` на том же порту `3000`.

```bash
cd /var/www/BZRMarketis/frontend
pm2 start ecosystem.dev.config.js
# или
npm run dev
```

---

## Полезные команды PM2

```bash
pm2 list
pm2 show marketis
pm2 logs marketis
pm2 logs marketis --err
pm2 flush marketis
pm2 stop marketis
pm2 delete marketis
```

Логи процесса: `/root/.pm2/logs/`, префикс `marketis-`.

---

## Проверка после деплоя

```bash
# HTTP и SSR
curl -sI "https://marketis.by/" | head -5
curl -sL "https://marketis.by/glossary" | grep -oE '<link rel="canonical" href="[^"]+"'
curl -sL "https://marketis.by/company" | grep -oE '<link rel="canonical" href="[^"]+"'
```

Ожидаемо: `200`, в HTML есть корректный `rel="canonical"`.

---

## Типичные проблемы

### Сборка упала (`npm run build`)

- Смотреть вывод ошибки в терминале.
- Проверить синтаксис в изменённых файлах `pages/`, `components/`, `utils/`.
- Пока сборка не прошла — **не** делать `pm2 restart` (иначе останется старый `.next` или битый билд).

### После restart старый код

1. Убедиться, что `npm run build` завершился успешно.
2. Проверить cwd процесса: `pm2 show marketis` → `exec cwd` = `/var/www/BZRMarketis/frontend`.
3. Не перезапустить случайно `marketis.tech`.

### Порт 3000 занят

```bash
ss -tlnp | grep 3000
pm2 list
```

Остановить лишний процесс (`marketis-dev` / второй Next) перед стартом prod.

### Env не обновился

```bash
pm2 restart marketis --update-env
```

Для `NEXT_PUBLIC_*` всё равно нужен **новый** `npm run build`.

---

## Краткий чеклист

1. `cd /var/www/BZRMarketis/frontend`
2. `npm run build`
3. `pm2 restart marketis`
4. `pm2 logs marketis --lines 30`
5. Проверить сайт / curl canonical
