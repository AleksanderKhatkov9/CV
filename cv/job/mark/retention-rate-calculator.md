# Калькулятор Retention Rate

**Дата:** 03.09.2026  
**Проект:** BZRMarketis  
**Страница:** https://marketis.by/glossary/bilbord-8

---

## 1. Назначение

**Калькулятор Retention Rate** — интерактивный виджет по исходному скрипту: коэффициент удержания клиентов за период с отраслевым выводом.

Пользователь вводит:

- **сферу бизнеса**;
- количество клиентов на **начало** периода;
- количество **новых** клиентов за период;
- количество клиентов на **конец** периода.

Калькулятор возвращает:

- название сферы;
- Retention Rate;
- флаг `is_below_target`;
- стратегический вывод (`strategic_conclusion`);
- уровень (`success` / `warning`).

Порог зависит от выбранной сферы (например, SaaS — 95%, e-commerce — 85%). Если Retention ниже нормы сферы, вывод предупреждает о риске.

Расчёт выполняется **Python-скриптом** на сервере. Фронтенд (Next.js) отправляет данные в Laravel API, Laravel запускает скрипт и возвращает JSON.

---

## 2. Архитектура

```
Пользователь (браузер)
        │
        ▼
Next.js — RetentionRateCalculator.js
        │  POST /api/tools/retention-rate
        ▼
Laravel — RetentionRateController.php
        │  Process::run()
        ▼
Python — retention_rate_calculator.py
        │
        ▼
JSON-ответ → фронтенд → отображение результата
```

### Стек

| Слой | Технология | Файл |
|------|------------|------|
| UI | React / Next.js 12 | `frontend/components/Glossary/RetentionRateCalculator.js` |
| Стили | Sass | `frontend/styles/glossary.scss` |
| API | Laravel 10 | `backend/app/Http/Controllers/Backend/Tools/RetentionRateController.php` |
| Расчёт | Python 3.11 | `python/retention_rate_calculator.py` |
| Конфиг | Laravel config | `backend/config/python.php` |
| Тесты API | — | маршрутного Feature-теста нет |
| Тесты UI | файл под Jest, раннер не подключён | `frontend/components/Glossary/RetentionRateCalculator.test.js` |

---

## 3. Структура файлов

```
BZRMarketis/
├── python/
│   ├── retention_rate_calculator.py    # логика расчёта + CLI/JSON
│   ├── venv/
│   └── .gitignore
├── backend/
│   ├── app/
│   │   ├── Console/RunRetentionRateCalculator.php
│   │   └── Http/Controllers/Backend/Tools/RetentionRateController.php
│   ├── config/python.php
│   ├── routes/api.php                  # POST /api/tools/retention-rate
│   └── tests/Feature/                   # RetentionRateRouteTest нет
└── frontend/
    ├── components/Glossary/
    │   ├── RetentionRateCalculator.js
    │   └── RetentionRateCalculator.test.js
    ├── pages/glossary/[slug].js
    └── styles/glossary.scss
```

---

## 4. Формула расчёта

### Retention Rate

```
Удержанные = Конец − Новые
Retention Rate (%) = (Удержанные / Старт) × 100
```

Новые клиенты не входят в удержание: считается, какая доля **стартовой** базы осталась к концу периода.

### Отраслевые пороги

| Ключ | Сфера | Целевой Retention |
|------|-------|-------------------|
| `saas` | B2B SaaS / Подписки | 95% |
| `ecommerce` | E-commerce / Интернет-магазины | 85% |
| `telecom` | Телеком и связь | 97% |
| `mobile_apps` | Мобильные приложения (B2C) | 75% |
| `services` | Сфера услуг (B2C/B2B) | 90% |
| `trade` | Торговля (Опт и розница / Офлайн) | 88% |
| `agro` | Агропромышленный комплекс и фермерство | 92% |
| `logistics` | Логистика и транспортные услуги | 94% |
| `advertising` | Рекламные услуги и агентства | 85% |
| `pharma` | Фармацевтика (B2B/Дистрибьюторы) | 93% |
| `medicine` | Медицинские центры и клиники | 95% |

### Пример (демо из скрипта)

| Показатель | Значение |
|------------|----------|
| Сфера | `ecommerce` |
| Клиентов на начало | 1000 |
| Новых за период | 300 |
| Клиентов на конец | 1120 |

Расчёт:

- Удержанные: `1120 − 300 = 820`
- Retention Rate: `(820 / 1000) × 100 = 82%`
- Норма e-commerce — 85%
- `82% < 85%` → `is_below_target: true`, `insight_level: warning`

### Интерпретация (`insight_level`)

| Условие | Уровень |
|---------|---------|
| Retention ≥ 100% | `success` |
| Retention ≥ порога сферы | `success` |
| Retention < порога сферы | `warning` |

Текст `strategic_conclusion` зависит от сферы (формулировки исходного скрипта).

---

## 5. API

### Endpoint

```
POST /api/tools/retention-rate
```

**Content-Type:** `application/json`  
**Accept:** `application/json`

### Тело запроса

```json
{
  "customers_at_start": 1000,
  "new_customers_during": 300,
  "customers_at_end": 1120,
  "business_sphere": "ecommerce"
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
  "sphere": "E-commerce / Интернет-магазины",
  "retention_rate_percent": 82.0,
  "is_below_target": true,
  "strategic_conclusion": "⚠️ СИГНАЛ ДЛЯ E-COM: Retention Rate 82% ниже нормы ритейла (85.0%). ...",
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
  "error": "База клиентов на начало периода должна быть больше нуля."
}
```

### Пример запроса (curl)

```bash
curl -X POST "https://marketis.by/api/tools/retention-rate" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"customers_at_start":1000,"new_customers_during":300,"customers_at_end":1120,"business_sphere":"ecommerce"}'
```

---

## 6. Python-скрипт

### Путь

```
/var/www/BZRMarketis/python/retention_rate_calculator.py
```

Скрипт принимает CLI-аргументы и печатает один JSON-объект в stdout. При `ValueError` печатает `{"error": "..."}` и завершается с кодом 1.

### Запуск вручную (демо)

```bash
cd /var/www/BZRMarketis/python
source venv/bin/activate
python retention_rate_calculator.py --demo
```

Демо использует `1000 / 300 / 1120 / ecommerce` (кейс из исходного скрипта).

### Запуск с параметрами (JSON)

```bash
/var/www/BZRMarketis/python/venv/bin/python \
  /var/www/BZRMarketis/python/retention_rate_calculator.py \
  --start 1000 --acquired 300 --end 1120 --sphere ecommerce
```

### Аргументы CLI

| Аргумент | Описание |
|----------|----------|
| `--start` | Клиентов на начало периода |
| `--acquired` | Новых клиентов за период |
| `--end` | Клиентов на конец периода |
| `--sphere` | Сфера бизнеса (см. таблицу порогов) |
| `--demo` | Демо-расчёт: 1000 / 300 / 1120 / ecommerce |

Laravel передаёт те же флаги: `--start`, `--acquired`, `--end`, `--sphere`.

---

## 7. Laravel

### Контроллер

`RetentionRateController::calculate`:

1. Валидирует JSON-тело запроса (включая список сфер).
2. Запускает Python через `Process::timeout(30)`.
3. Возвращает JSON скрипта как есть или `{ "error": "..." }` с кодом 422/503.

### Маршрут

`backend/routes/api.php`:

```php
Route::post('/tools/retention-rate', [RetentionRateController::class, 'calculate'])->name('tools.retention-rate');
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

После изменения `.env`:

```bash
php artisan config:clear
```

---

## 8. Фронтенд

### Где отображается

Виджет встраивается в HTML описания термина меткой:

```html
<div data-calculator="retention"></div>
```

Парсер: `frontend/lib/parseContent.js`. Если меток нет, для `bilbord-8` / id `8` Churn и Retention добавляются в конец статьи.

### Компонент

`frontend/components/Glossary/RetentionRateCalculator.js`

Форма:

- селект сферы бизнеса (`business_sphere`, по умолчанию `ecommerce`);
- три числовых поля (старт / новые / конец);
- кнопка «Рассчитать».

Запрос:

```
POST ${NEXT_PUBLIC_API_URL}/tools/retention-rate
```

Если `NEXT_PUBLIC_API_URL` не задан, используется `https://marketis.by/api`.

Отображение результата:

- сфера (`sphere`);
- Retention Rate;
- текст `strategic_conclusion`;
- CSS-модификатор `.churn-calculator__result--${insight_level}`.

### Переменные окружения

`frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=https://marketis.by/api
NEXT_PUBLIC_BACKEND_URL=https://marketis.by
```

---

## 9. Деплой изменений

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

Пересборка нужна при изменении `RetentionRateCalculator.js`, `[slug].js` или стилей.

### Python

При изменении только `retention_rate_calculator.py` пересборка фронтенда не нужна. Достаточно убедиться, что скрипт доступен по пути из `config/python.php`.

---

## 10. Как добавить калькулятор на другую страницу

Компонент `RetentionRateCalculator.js` не менять: импортировать и показать.

```javascript
import RetentionRateCalculator from '../../components/Glossary/RetentionRateCalculator';

<RetentionRateCalculator />
```

---

## 11. Диагностика проблем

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
  /var/www/BZRMarketis/python/retention_rate_calculator.py --demo

# 2. API
curl -X POST "https://marketis.by/api/tools/retention-rate" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"customers_at_start":1000,"new_customers_during":300,"customers_at_end":1120,"business_sphere":"ecommerce"}'
```

### Автотесты

Маршрутного теста `RetentionRateRouteTest` нет. Файл UI-теста есть, но в `frontend/package.json` нет Jest и скрипта `test`, команда `npx jest` к проекту не подключена.

---

## 12. Связанные документы

- [project.md](./project.md) — обзор проекта
- [churn-rate-calculator.md](./churn-rate-calculator.md) — Churn Rate, та же страница `bilbord-8`
- [../README.md](../README.md)
