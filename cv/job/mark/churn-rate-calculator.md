# Калькулятор Churn Rate

**Дата:** 03.09.2026  
**Проект:** BZRMarketis  
**Страница:** https://marketis.by/glossary/bilbord-8

---

## 1. Назначение

**Калькулятор Churn Rate** — интерактивный виджет по исходному скрипту: коэффициент оттока клиентов за период с отраслевым выводом.

Пользователь вводит:

- **сферу бизнеса**;
- количество клиентов на **начало** периода;
- количество **новых** клиентов за период;
- количество клиентов на **конец** периода.

Калькулятор возвращает:

- название сферы;
- число ушедших клиентов;
- Churn Rate;
- флаг `is_danger`;
- стратегический вывод (`strategic_conclusion`);
- уровень (`success` / `warning`).

Порог зависит от выбранной сферы (например, SaaS и медицина — 5%, e-commerce — 15%). Если ушедших меньше нуля, это отрицательный отток (Net Negative Churn), а не ошибка. Если ушедших ноль — идеальное удержание.

Расчёт выполняется **Python-скриптом** на сервере. Фронтенд (Next.js) отправляет данные в Laravel API, Laravel запускает скрипт и возвращает JSON.

---

## 2. Архитектура

```
Пользователь (браузер)
        │
        ▼
Next.js — ChurnRateCalculator.js
        │  POST /api/tools/churn-rate
        ▼
Laravel — ChurnRateController.php
        │  Process::run()
        ▼
Python — churn_rate_calculator.py
        │
        ▼
JSON-ответ → фронтенд → отображение результата
```

### Стек

| Слой | Технология | Файл |
|------|------------|------|
| UI | React / Next.js 12 | `frontend/components/Glossary/ChurnRateCalculator.js` |
| Стили | Sass | `frontend/styles/glossary.scss` |
| API | Laravel 10 | `backend/app/Http/Controllers/Backend/Tools/ChurnRateController.php` |
| Расчёт | Python 3.11 | `python/churn_rate_calculator.py` |
| Конфиг | Laravel config | `backend/config/python.php` |
| Тесты API | — | маршрутного Feature-теста нет |
| Тесты UI | файл под Jest, раннер не подключён | `frontend/components/Glossary/ChurnRateCalculator.test.js` |

---

## 3. Структура файлов

```
BZRMarketis/
├── python/
│   ├── churn_rate_calculator.py    # логика расчёта + CLI/JSON
│   ├── venv/                       # виртуальное окружение Python
│   └── .gitignore                  # venv/, __pycache__/
├── backend/
│   ├── app/
│   │   ├── Console/RunChurnRateCalculator.php
│   │   └── Http/Controllers/Backend/Tools/ChurnRateController.php
│   ├── config/python.php
│   ├── routes/api.php              # POST /api/tools/churn-rate
│   └── tests/Feature/               # ChurnRateRouteTest нет
└── frontend/
    ├── components/Glossary/
    │   ├── ChurnRateCalculator.js
    │   └── ChurnRateCalculator.test.js
    ├── pages/glossary/[slug].js    # подключение виджета
    └── styles/glossary.scss
```

> **Важно:** исходный код скрипта хранится в `python/`, а не внутри `python/venv/`. Папка `venv/` — только для окружения и зависимостей.

---

## 4. Формула расчёта

### Баланс клиентской базы

```
Конец периода = Старт + Новые − Ушедшие
```

Отсюда:

```
Ушедшие = Старт + Новые − Конец
```

Если `Ушедшие < 0`, это **отрицательный отток** (Net Negative Churn): скрипт возвращает `lost_customers = 0`, `churn_rate_percent = 0` и текст про органический прирост.

Если `Ушедшие = 0`, это **идеальное удержание**: Churn = 0%, Retention = 100%.

### Churn Rate

```
Churn Rate (%) = (Ушедшие / Старт) × 100
```

### Отраслевые пороги

| Ключ | Сфера | Критический отток |
|------|-------|-------------------|
| `saas` | B2B SaaS / Подписки | 5% |
| `ecommerce` | E-commerce / Интернет-магазины | 15% |
| `telecom` | Телеком и связь | 3% |
| `mobile_apps` | Мобильные приложения (B2C) | 25% |
| `services` | Сфера услуг (B2C/B2B) | 10% |
| `trade` | Торговля (Опт и розница / Офлайн) | 12% |
| `agro` | Агропромышленный комплекс и фермерство | 8% |
| `logistics` | Логистика и транспортные услуги | 6% |
| `advertising` | Рекламные услуги и агентства | 15% |
| `pharma` | Фармацевтика (B2B/Дистрибьюторы) | 7% |
| `medicine` | Медицинские центры и клиники | 5% |

### Пример (демо из скрипта)

| Показатель | Значение |
|------------|----------|
| Сфера | `medicine` |
| Клиентов на начало | 1000 |
| Новых за период | 100 |
| Клиентов на конец | 1020 |

Расчёт:

- Ушедшие: `1000 + 100 − 1020 = 80`
- Churn Rate: `(80 / 1000) × 100 = 8%`
- Норма медицины — 5%
- `8% > 5%` → `is_danger: true`, `insight_level: warning`

### Интерпретация (`insight_level`)

| Условие | Уровень |
|---------|---------|
| Ушедшие ≤ 0 | `success` |
| Churn ≤ порога сферы | `success` |
| Churn > порога сферы | `warning` |

---

## 5. API

### Endpoint

```
POST /api/tools/churn-rate
```

**Content-Type:** `application/json`  
**Accept:** `application/json`

### Тело запроса

```json
{
  "customers_at_start": 1000,
  "new_customers_during": 100,
  "customers_at_end": 1020,
  "business_sphere": "medicine"
}
```

### Валидация (Laravel)

| Поле | Правила |
|------|---------|
| `customers_at_start` | обязательное, integer, min: 1 |
| `new_customers_during` | обязательное, integer, min: 0 |
| `customers_at_end` | обязательное, integer, min: 0 |
| `business_sphere` | обязательное, одно из: `saas`, `ecommerce`, `telecom`, `mobile_apps`, `services`, `trade`, `agro`, `logistics`, `advertising`, `pharma`, `medicine` |

### Успешный ответ (200)

```json
{
  "sphere": "Медицинские центры и клиники",
  "lost_customers": 80,
  "churn_rate_percent": 8.0,
  "is_danger": true,
  "strategic_conclusion": "⚠️ ВНИМАНИЕ МЕДЦЕНТРА: Отток пациентов 8.0% выше 5.0% ...",
  "insight_level": "warning"
}
```

Контроллер не преобразует ответ: в браузер уходит JSON, который напечатал Python (`json.dumps`). Поле `insight_level` добавлено для стилей виджета; формулы и тексты скрипта не менялись.

### Ошибки

| Код | Причина |
|-----|---------|
| 422 | Ошибки валидации Laravel, некорректные данные или ошибка Python-скрипта |
| 503 | Python или скрипт не найден на сервере (`Калькулятор временно недоступен`) |

Пример ошибки скрипта:

```json
{
  "error": "Количество клиентов на начало периода должно быть больше нуля."
}
```

### Пример запроса (curl)

```bash
curl -X POST "https://marketis.by/api/tools/churn-rate" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"customers_at_start":1000,"new_customers_during":100,"customers_at_end":1020,"business_sphere":"medicine"}'
```

### Тестирование через Postman

Проверяет тот же endpoint, что вызывает `ChurnRateCalculator.js` (`POST ${NEXT_PUBLIC_API_URL}/tools/churn-rate`).

#### Настройка запроса

| Параметр | Значение |
|----------|----------|
| Method | `POST` |
| URL (prod) | `https://marketis.by/api/tools/churn-rate` |
| URL (локально) | `http://localhost:<port>/api/tools/churn-rate` |

**Headers:**

| Key | Value |
|-----|-------|
| `Content-Type` | `application/json` |
| `Accept` | `application/json` |

**Body** → `raw` → `JSON`:

```json
{
  "customers_at_start": 1000,
  "new_customers_during": 100,
  "customers_at_end": 1020,
  "business_sphere": "medicine"
}
```

Допустимые значения `business_sphere`: `saas`, `ecommerce`, `telecom`, `mobile_apps`, `services`, `trade`, `agro`, `logistics`, `advertising`, `pharma`, `medicine`.

#### Ожидаемый успешный ответ

- Status: `200 OK`
- Body: JSON с полями `sphere`, `lost_customers`, `churn_rate_percent`, `is_danger`, `strategic_conclusion`, `insight_level`

Пример для данных выше (medicine, порог 5%):

```json
{
  "sphere": "Медицинские центры и клиники",
  "lost_customers": 80,
  "churn_rate_percent": 8.0,
  "is_danger": true,
  "strategic_conclusion": "⚠️ ВНИМАНИЕ МЕДЦЕНТРА: ...",
  "insight_level": "warning"
}
```

#### Контрольные кейсы

| Кейс | Body (ключевые поля) | Ожидание |
|------|----------------------|----------|
| Нормальный отток выше порога | `1000 / 100 / 1020 / medicine` | `200`, `lost_customers: 80`, `churn_rate_percent: 8`, `insight_level: warning` |
| Идеальное удержание | `1000 / 100 / 1100 / medicine` | `200`, `lost_customers: 0`, `churn_rate_percent: 0`, `insight_level: success` |
| Отрицательный отток | `1000 / 100 / 1200 / medicine` | `200`, `lost_customers: 0`, `churn_rate_percent: 0`, `insight_level: success` |
| Невалидная сфера | `"business_sphere": "unknown"` | `422` (валидация Laravel) |
| `customers_at_start` = 0 | `"customers_at_start": 0` | `422` |

#### Автотесты Postman (вкладка Tests)

```js
pm.test("Status 200", () => pm.response.to.have.status(200));

const data = pm.response.json();

pm.test("Has sphere", () => pm.expect(data).to.have.property("sphere"));
pm.test("Has lost_customers", () => pm.expect(data).to.have.property("lost_customers"));
pm.test("Has churn_rate_percent", () => pm.expect(data).to.have.property("churn_rate_percent"));
pm.test("Has strategic_conclusion", () => pm.expect(data).to.have.property("strategic_conclusion"));
pm.test("Has insight_level", () => {
  pm.expect(data.insight_level).to.be.oneOf(["success", "warning"]);
});
```

Для кейса `1000 / 100 / 1020 / medicine`:

```js
pm.test("Medicine warning case", () => {
  const data = pm.response.json();
  pm.expect(data.lost_customers).to.eql(80);
  pm.expect(data.churn_rate_percent).to.eql(8);
  pm.expect(data.insight_level).to.eql("warning");
});
```

Auth / токен для этого endpoint не требуется.

---

## 6. Python-скрипт

### Путь

```
/var/www/BZRMarketis/python/churn_rate_calculator.py
```

Скрипт принимает CLI-аргументы и печатает один JSON-объект в stdout. При `ValueError` печатает `{"error": "..."}` и завершается с кодом 1.

### Запуск вручную (демо)

```bash
cd /var/www/BZRMarketis/python
source venv/bin/activate
python churn_rate_calculator.py --demo
```

Демо использует `1000 / 100 / 1020 / medicine` (стандартный кейс из исходного скрипта).

### Запуск с параметрами (JSON)

```bash
/var/www/BZRMarketis/python/venv/bin/python \
  /var/www/BZRMarketis/python/churn_rate_calculator.py \
  --start 1000 --acquired 100 --end 1020 --sphere medicine
```

### Аргументы CLI

| Аргумент | Описание |
|----------|----------|
| `--start` | Клиентов на начало периода |
| `--acquired` | Новых клиентов за период |
| `--end` | Клиентов на конец периода |
| `--sphere` | Сфера бизнеса (см. таблицу порогов) |
| `--demo` | Демо-расчёт: 1000 / 100 / 1020 / medicine |

Laravel передаёт те же флаги: `--start`, `--acquired`, `--end`, `--sphere`.

---

## 7. Laravel

### Контроллер

`ChurnRateController::calculate`:

1. Валидирует JSON-тело запроса (включая список сфер).
2. Запускает Python через `Process::timeout(30)`.
3. Возвращает JSON скрипта как есть или `{ "error": "..." }` с кодом 422/503.

### Маршрут

`backend/routes/api.php`:

```php
Route::post('/tools/churn-rate', [ChurnRateController::class, 'calculate'])->name('tools.churn-rate');
```

### Artisan-команда

Для проверки работы скрипта без API:

Классы `Run*Calculator` лежат в `backend/app/Console/` (namespace `App\Console\Commands`). `App\Console\Kernel` подключает только каталог `app/Console/Commands`, его в репозитории нет, поэтому `php artisan python:*` не зарегистрированы. Демо-запуск — прямой вызов скрипта с `--demo`. Сайт ходит в `POST /api/tools/…`, не в Artisan.

### Конфигурация

Файл: `backend/config/python.php`

```php
return [
    'bin' => env('PYTHON_BIN', dirname(base_path()).'/python/venv/bin/python'),
    'scripts_path' => env('PYTHON_SCRIPTS_PATH', dirname(base_path()).'/python'),
];
```

Опционально в `backend/.env`:

```env
PYTHON_BIN=/var/www/BZRMarketis/python/venv/bin/python
PYTHON_SCRIPTS_PATH=/var/www/BZRMarketis/python
```

После изменения `.env`:

```bash
php artisan config:clear
```

---

## 8. Фронтенд

### Где отображается

Виджет встраивается **в HTML описания** термина. `parseContent` заменяет метку на React-компонент.

В тексте статьи (админка TinyMCE):

```html
<div data-calculator="churn"></div>
<div data-calculator="retention"></div>
```

Файл парсера: `frontend/lib/parseContent.js`  
Страница: `frontend/pages/glossary/[slug].js`

```javascript
parseContent(withCalculatorPlaceholders(currentTerm.description, {
  slug,
  id: currentTerm.id,
}), glossaryCalculators)
```

Если в HTML нет `data-calculator`, для slug `bilbord-8` или id `8` в конец описания добавляются метки `churn` и `retention` (`DEFAULT_CALCULATORS`).

Чтобы поставить виджет между абзацами, вставьте метку в нужное место статьи. Тогда автодобавление в конец не сработает.

### Компонент

`frontend/components/Glossary/ChurnRateCalculator.js` — готовый виджет, его не нужно переписывать для вывода на страницу.

Форма:

- селект сферы бизнеса (`business_sphere`, по умолчанию `medicine`);
- три числовых поля (старт / новые / конец);
- кнопка «Рассчитать».

Запрос:

```
POST ${NEXT_PUBLIC_API_URL}/tools/churn-rate
```

Если `NEXT_PUBLIC_API_URL` не задан, используется `https://marketis.by/api`.

Отображение результата:

- сфера (`sphere`);
- число ушедших (`lost_customers`);
- Churn Rate;
- текст `strategic_conclusion`;
- CSS-модификатор `.churn-calculator__result--${insight_level}`.

### Переменные окружения

`frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=https://marketis.by/api
NEXT_PUBLIC_BACKEND_URL=https://marketis.by
```

`NEXT_PUBLIC_BACKEND_URL` используется страницей глоссария для SSR (`GET /api/glossary/slug/{id}`).

---

## 9. Установка и настройка Python

### Требования

- Ubuntu 22.04
- Python 3.11 (рекомендуется)

### Установка (если ещё не установлено)

```bash
sudo apt update
sudo apt install python3.11 python3.11-venv python3.11-dev
```

### Создание venv

```bash
cd /var/www/BZRMarketis/python
python3.11 -m venv venv
source venv/bin/activate
pip install --upgrade pip
```

Скрипт использует только стандартную библиотеку (`argparse`, `json`, `sys`). Дополнительные пакеты не требуются.

### Права доступа

Пользователь PHP-FPM (`www-data`) должен иметь доступ к папке `python/`:

```bash
sudo chown -R deployer:www-data /var/www/BZRMarketis/python
sudo chmod -R 775 /var/www/BZRMarketis/python
```

---

## 10. Деплой изменений

### Backend (Laravel)

```bash
cd /var/www/BZRMarketis/backend
php artisan config:clear
php artisan route:clear
```

### Frontend (Next.js)

```bash
cd /var/www/BZRMarketis/frontend
npm run build
pm2 restart marketis
```

Пересборка нужна при изменении `ChurnRateCalculator.js`, `[slug].js` или стилей.

### Python

При изменении только `churn_rate_calculator.py` пересборка фронтенда не нужна. Достаточно убедиться, что скрипт доступен по пути из `config/python.php`.

---

## 11. Как добавить калькулятор на другую страницу

Компонент `ChurnRateCalculator.js` не менять.

### Вариант A: другой термин глоссария

В HTML описания вставить метку:

```html
<div data-calculator="churn"></div>
```

Либо добавить slug/id в `DEFAULT_CALCULATORS` в `frontend/lib/parseContent.js`.

### Вариант B: отдельная страница

1. Создать страницу в `frontend/pages/`.
2. Импортировать `ChurnRateCalculator`.
3. При необходимости вынести стили в отдельный SCSS-файл.

### Вариант C: статья или другой раздел

Импортировать компонент в нужный `pages/*.js` и отобразить:

```javascript
import ChurnRateCalculator from '../../components/Glossary/ChurnRateCalculator';

<ChurnRateCalculator />
```

---

## 12. Диагностика проблем

| Симптом | Возможная причина | Решение |
|---------|-------------------|---------|
| «Калькулятор временно недоступен» | Нет Python или скрипта | Проверить пути в `config/python.php` |
| 422 при расчёте | Некорректные числа, неизвестная сфера или ошибка Python-скрипта | Проверить тело запроса и значения формы |
| Виджет не отображается | Нет метки `data-calculator` и неверный slug/id | Проверить HTML статьи и `DEFAULT_CALCULATORS` в `parseContent.js` |
| API 404 | Маршрут не зарегистрирован | `php artisan route:clear` |
| Старые пути Python | Закеширован config | `php artisan config:clear` |

### Проверка цепочки

```bash
# 1. Python
/var/www/BZRMarketis/python/venv/bin/python \
  /var/www/BZRMarketis/python/churn_rate_calculator.py --demo

# 2. API
curl -X POST "https://marketis.by/api/tools/churn-rate" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"customers_at_start":1000,"new_customers_during":100,"customers_at_end":1020,"business_sphere":"medicine"}'
```

### Автотесты

Маршрутного теста `ChurnRateRouteTest` нет. Файл UI-теста есть, но в `frontend/package.json` нет Jest и скрипта `test`, команда `npx jest` к проекту не подключена.

---

## 13. Связанные документы

- [project.md](./project.md) — обзор проекта
- [retention-rate-calculator.md](./retention-rate-calculator.md) — Retention Rate, та же страница `bilbord-8`
- [../README.md](../README.md)
