# BZRMarketis

Laravel + Next.js + MySQL + Nginx + Python.

Один и тот же код приложения для сервера (OSPanel) и локального Docker. Различие — только переменные окружения.

## Технологический стек

- **Frontend:** Next.js 12 (Pages Router), React 17, SCSS, PM2
- **Backend:** Laravel 10, PHP 8.1+, MoonShine 2.x (Админ-панель)
- **Скрипты и вычисления:** Python 3.11 (изолированный запуск из Laravel)
- **База данных и кэш:** MySQL, Redis
- **Инфраструктура:** Nginx, PM2 (процесс `marketis`, порт 3000). Docker Compose используется только локально, на сервере его не запускают.

---

## Ветки


| Ветка  | Назначение                                                          |
| ------ | ------------------------------------------------------------------- |
| `main`   | Код как на сервере (OSPanel, https://marketis.by). Не запускайте здесь `docker compose`. |
| `dev`    | Локальная разработка + Docker Compose.                                                    |
| `docker` | Тот же локальный стек, что `dev`; ветка связана с `origin/docker`.                        |
| `uix`    | Новый дизайн — пока не трогать.                                                            |


### Sync

- `main` → `dev`: обычный `git merge` (подтянуть серверные фиксы), затем `docker compose up`.
- `dev` → `main`: только когда готовы выкладывать; код app должен соблюдать dual-env (см. ниже). Merge в `main` — отдельное решение, не «по умолчанию».

Docker-инфра (compose, Dockerfile и т.д.) может лежать в репозитории; на сервере её просто не используют.

**Docker-only пути (инфра, не бизнес-логика):**

```
docker-compose.yml
docker-compose.dev.yml
docker/
backend/Dockerfile
backend/docker-entrypoint.sh
backend/.dockerignore
frontend/Dockerfile
frontend/Dockerfile.dev
frontend/.dockerignore
.dockerignore
```

---

## Dual-env: роуты и файлы

Поведение URL/API и путей задаётся env при старте, а не разными ветками кода.


| Переменная                           | Локально (Docker)              | Сервер (OSPanel)                             |
| ------------------------------------ | ------------------------------ | -------------------------------------------- |
| `NEXT_PUBLIC_BACKEND_URL`            | `http://marketis.loc`          | `https://marketis.by`                        |
| `BACKEND_SERVER_URL`                 | `http://backend:8000`          | не задавать (fallback `https://marketis.by`) |
| `APP_URL`                            | `http://marketis.loc`          | `https://marketis.by`                        |
| `PYTHON_BIN` / `PYTHON_SCRIPTS_PATH` | `/opt/venv/...`, `/opt/python` | хостовые пути на сервере                     |
| `DB_HOST`                            | `db`                           | как в серверном `.env`                       |

Точка входа на фронте: `frontend/lib/backendUrl.js`.  
Серверный `.env` **не коммитить** и не перезаписывать из `.env.loc`.

В глоссарии калькуляторы считаются на сервере: **React → Laravel → Python**. Страница термина задаётся в `frontend/lib/parseContent.js` (`DEFAULT_CALCULATORS`).

| Калькулятор | Термин | Документация |
|-------------|--------|--------------|
| Churn Rate и Retention Rate | `/glossary/bilbord-8` | [churn](doc/churn-rate-calculator.md), [retention](doc/retention-rate-calculator.md) |
| GTM (юнит-экономика) | `/glossary/go-to-market-strategy-62` | [gtm-calculator.md](doc/gtm-calculator.md) |
| LFL | `/glossary/lfl-analiz-63` | [lfl-calculator.md](doc/lfl-calculator.md) |
| XYZ-анализ | `/glossary/xyz-analiz-64` | [xyz-calculator.md](doc/xyz-calculator.md) |

Общая схема: [интеграция Python](doc/project.md#интеграция-python-калькуляторы).

---

## Локально (Docker) — ветка `dev`

Требования: [Docker](https://docs.docker.com/get-docker/), [Docker Compose](https://docs.docker.com/compose/install/).

Подробности: [docker/README.md](docker/README.md).

```bash
# hosts: 127.0.0.1 marketis.loc
docker compose up --build -d

# hot reload фронта
docker compose -f docker-compose.dev.yml up --build
```

Первый запуск backend: при отсутствии `backend/.env` копируется из `backend/.env.loc`; Composer-зависимости ставятся в контейнере при необходимости.


| Сервис   | URL / порт                      |
| -------- | ------------------------------- |
| Nginx    | `http://marketis.loc` (порт 80) |
| Frontend | `:3000`                         |
| Backend  | `:8000`                         |
| MySQL    | хост `8102` → контейнер `3306`  |


```bash
docker compose exec backend sh
docker compose logs -f backend
docker compose down          # остановить
docker compose down -v       # + удалить volumes
```

### Python


| Переменная            | В Docker               |
| --------------------- | ---------------------- |
| `PYTHON_BIN`          | `/opt/venv/bin/python` |
| `PYTHON_SCRIPTS_PATH` | `/opt/python`          |


```bash
docker compose exec backend php artisan python:retention-rate
docker compose exec backend php artisan python:churn-rate
```

### Тесты

```bash
docker compose exec backend php artisan test
```

Документация: [backend/doc/INDEX.md](backend/doc/INDEX.md).

---

## Сервер (OSPanel) — ветка `main`

1. `git checkout main && git pull`
2. Свой `backend/.env` и env Next **не трогать** при pull
3. Nginx: корневой `[nginx/default.conf](nginx/default.conf)` (не `docker/nginx/`)
4. `docker compose` на сервере **не запускать**

Без `BACKEND_SERVER_URL` фронт SSR ходит на `https://marketis.by` (безопасный дефолт).

Деплой фронта на сервере, только после проверки на `http://marketis.loc`:

```bash
cd frontend && npm run build && pm2 restart marketis
```

Дополнительно в `doc/`: `analys.md`, `seo.md`, `adaptivity-styles-audit.md`, `refactoring.md`, `pm2-restart.md`.