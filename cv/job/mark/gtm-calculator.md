# Калькулятор GTM (юнит-экономика)

**Дата:** 22.09.2026  
**Проект:** BZRMarketis
**Страница:** https://marketis.by/glossary/go-to-market-strategy-62

---

## 1. Назначение

**Калькулятор GTM** — интерактивный виджет базовой юнит-экономики go-to-market стратегии: воронка показы → лиды → покупатели, CAC, LTV, ROMI и готовность к масштабированию по LTV / CAC.

Пользователь вводит:

- **показы / охват**;
- **конверсию в лид**, %;
- **конверсию лид → оплата**, %;
- **маркетинговый бюджет**;
- **средний чек**;
- **число повторных покупок / месяцев** (retention);
- **себестоимость на 1 покупку** (COGS).

Калькулятор возвращает:

- число лидов и покупателей;
- CAC, LTV, LTV / CAC;
- общую выручку, чистую прибыль, ROMI %;
- интерпретацию и `insight_level` (`success` / `warning`).

Расчёт выполняется **Python-скриптом** на сервере. Фронтенд (Next.js) отправляет данные в Laravel API, Laravel запускает скрипт и возвращает JSON.

Рядом в глоссарии, на других терминах:

- [lfl-calculator.md](./lfl-calculator.md) — `/glossary/lfl-analiz-63`
- [xyz-calculator.md](./xyz-calculator.md) — `/glossary/xyz-analiz-64`
- [churn-rate-calculator.md](./churn-rate-calculator.md) и [retention-rate-calculator.md](./retention-rate-calculator.md) — `/glossary/bilbord-8`

---

## 2. Архитектура

```
Пользователь (браузер)
        │
        ▼
Next.js — GtmCalculator.js
        │  POST /api/tools/gtm
        ▼
Laravel — GTMController.php
        │  Process::run()
        ▼
Python — gtm_calculator.py
        │
        ▼
JSON-ответ → фронтенд → отображение результата
```

Классы `Run*Calculator` лежат в `backend/app/Console/` (namespace `App\Console\Commands`). `App\Console\Kernel` подключает только каталог `app/Console/Commands`, его в репозитории нет, поэтому `php artisan python:*` не зарегистрированы. Демо-запуск — прямой вызов скрипта с `--demo`. Сайт ходит в `POST /api/tools/…`, не в Artisan.

### Стек

| Слой | Технология | Файл |
|------|------------|------|
| UI | React / Next.js 12 | `frontend/components/Glossary/GtmCalculator.js` |
| Стили | Sass | `frontend/styles/glossary.scss` |
| API | Laravel 10 | `backend/app/Http/Controllers/Backend/Tools/GTMController.php` |
| Расчёт | Python 3.11 | `python/gtm_calculator.py` |
| Конфиг | Laravel config | `backend/config/python.php` |
| Тесты API | PHPUnit | `backend/tests/Feature/GtmRouteTest.php` |
| Тесты UI | файл под Jest, раннер не подключён | `frontend/components/Glossary/GtmCalculator.test.js` |

---

## 3. Структура файлов

```
BZRMarketis/
├── python/
│   ├── gtm_calculator.py
│   ├── venv/
│   └── .gitignore
├── backend/
│   ├── app/
│   │   ├── Console/RunGTMCalculator.php
│   │   └── Http/Controllers/Backend/Tools/GTMController.php
│   ├── config/python.php
│   ├── routes/api.php                  # POST /api/tools/gtm
│   └── tests/Feature/GtmRouteTest.php
└── frontend/
    ├── components/Glossary/
    │   ├── GtmCalculator.js
    │   └── GtmCalculator.test.js
    ├── lib/parseContent.js             # метка data-calculator="gtm"
    ├── pages/glossary/[slug].js
    └── styles/glossary.scss
```

> **Важно:** исходный код скрипта хранится в `python/`, а не внутри `python/venv/`.

---

## 4. Формула расчёта

```
Лиды           = floor(Показы × CR_to_lead / 100)
Покупатели     = floor(Лиды × CR_to_pay / 100)
CAC            = Маркетинговый бюджет / Покупатели
Маржа заказа   = Средний чек − COGS
LTV            = Маржа заказа × Retention
Выручка        = Покупатели × Средний чек × Retention
COGS всего     = Покупатели × COGS × Retention
Валовая прибыль = Выручка − COGS всего
Чистая прибыль = Валовая прибыль − Маркетинговый бюджет
LTV / CAC      = LTV / CAC
ROMI %         = (Чистая прибыль / Бюджет) × 100
```

Ограничения скрипта:

- показы ≥ 1;
- конверсии в диапазоне (0; 100];
- бюджет, средний чек и retention > 0;
- COGS ≥ 0;
- при `customers == 0` — ошибка (увеличить охват или конверсии).

### Интерпретация (`insight_level`)

| Условие | Уровень | Смысл |
|---------|---------|--------|
| LTV / CAC < 1 | `warning` | Убыточная стратегия |
| 1 ≤ LTV / CAC ≤ 3 | `warning` | Зона риска, малый запас прочности |
| LTV / CAC > 3 | `success` | Здоровая экономика, готовность к масштабированию |

### Пример (демо из скрипта)

| Показатель | Значение |
|------------|----------|
| Показы | 50 000 |
| CR → лид | 3% |
| CR лид → оплата | 8% |
| Бюджет | 4 500 |
| Средний чек | 150 |
| Retention | 6 |
| COGS | 20 |

Результат: 1 500 лидов, 120 покупателей, CAC 37.5, LTV 780, LTV/CAC 20.8, ROMI 1980%, `insight_level: success`.

---

## 5. API

### Endpoint

```
POST /api/tools/gtm
```

**Content-Type:** `application/json`  
**Accept:** `application/json`

### Тело запроса

```json
{
  "impressions": 50000,
  "cr_to_lead": 3.0,
  "cr_to_pay": 8.0,
  "marketing_spend": 4500,
  "item_price": 150,
  "retention_rate": 6.0,
  "coGS": 20
}
```

> Поле себестоимости в API называется **`coGS`** (как во фронте и валидации Laravel), в CLI Python — `--cogs`.

### Валидация (Laravel)

| Поле | Правила |
|------|---------|
| `impressions` | обязательное, integer, min: 1 |
| `cr_to_lead` | обязательное, numeric, gt: 0, max: 100 |
| `cr_to_pay` | обязательное, numeric, gt: 0, max: 100 |
| `marketing_spend` | обязательное, numeric, gt: 0 |
| `item_price` | обязательное, numeric, gt: 0 |
| `retention_rate` | обязательное, numeric, gt: 0 |
| `coGS` | обязательное, numeric, min: 0 |

### Успешный ответ (200)

```json
{
  "leads": 1500,
  "customers": 120,
  "cac": 37.5,
  "ltv": 780.0,
  "ltv_cac_ratio": 20.8,
  "total_revenue": 108000.0,
  "net_profit": 89100.0,
  "romi_percent": 1980.0,
  "interpretation": "LTV / CAC > 3: Классический эталон...",
  "insight_level": "success"
}
```

Контроллер не преобразует ответ: в браузер уходит JSON Python (`json.dumps`).

### Ошибки

| Код | Причина |
|-----|---------|
| 422 | Ошибки валидации Laravel или ошибка Python-скрипта |
| 503 | Python или скрипт не найден (`Калькулятор временно недоступен`) |

### Пример запроса (curl)

```bash
curl -X POST "https://marketis.by/api/tools/gtm" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"impressions":50000,"cr_to_lead":3,"cr_to_pay":8,"marketing_spend":4500,"item_price":150,"retention_rate":6,"coGS":20}'
```

---

## 6. Python-скрипт

### Путь

```
/var/www/BZRMarketis/python/gtm_calculator.py
```

### Запуск вручную (демо)

```bash
cd /var/www/BZRMarketis/python
source venv/bin/activate
python gtm_calculator.py --demo
```

### Запуск с параметрами

```bash
/var/www/BZRMarketis/python/venv/bin/python \
  /var/www/BZRMarketis/python/gtm_calculator.py \
  --impressions 50000 --cr-to-lead 3 --cr-to-pay 8 \
  --marketing-spend 4500 --item-price 150 --retention-rate 6 --cogs 20
```

### Аргументы CLI

| Аргумент | Описание |
|----------|----------|
| `--impressions` | Показы / охват |
| `--cr-to-lead` | Конверсия в лид, % |
| `--cr-to-pay` | Конверсия лид → оплата, % |
| `--marketing-spend` | Маркетинговый бюджет |
| `--item-price` | Средний чек |
| `--retention-rate` | Повторные покупки / месяцы |
| `--cogs` | Себестоимость на 1 покупку |
| `--demo` | Демо-расчёт (значения выше) |

---

## 7. Laravel

### Контроллер

`GTMController::calculate`:

1. Валидирует JSON-тело.
2. Запускает Python через `Process::timeout(30)`.
3. Возвращает JSON скрипта или `{ "error": "..." }` с кодом 422/503.

### Маршрут

```php
Route::post('/tools/gtm', [GTMController::class, 'calculate'])->name('tools.gtm');
```

### Artisan

Классы `Run*Calculator` лежат в `backend/app/Console/` (namespace `App\Console\Commands`). `App\Console\Kernel` подключает только каталог `app/Console/Commands`, его в репозитории нет, поэтому `php artisan python:*` не зарегистрированы. Демо-запуск — прямой вызов скрипта с `--demo`. Сайт ходит в `POST /api/tools/…`, не в Artisan.

### Конфигурация

Файл: `backend/config/python.php` — общие пути `PYTHON_BIN` / `PYTHON_SCRIPTS_PATH` (см. [churn-rate-calculator.md](./churn-rate-calculator.md)).

---

## 8. Фронтенд

### Где отображается

Метка в HTML описания термина:

```html
<div data-calculator="gtm"></div>
```

Если меток нет, `withCalculatorPlaceholders` добавляет только `gtm` для slug `go-to-market-strategy-62` или id `62` (`frontend/lib/parseContent.js`, карта `DEFAULT_CALCULATORS`).

### Компонент

`frontend/components/Glossary/GtmCalculator.js`

Запрос: `POST ${NEXT_PUBLIC_API_URL}/tools/gtm`. Если переменная не задана, компонент подставляет `https://marketis.tech/api`. В `frontend/.env.local` этого репозитория указан `https://marketis.by/api`.

Отображение: лиды, покупатели, CAC, LTV, LTV/CAC, выручка, прибыль, ROMI, текст `interpretation`, модификатор `.churn-calculator__result--${insight_level}`.

---

## 9. Установка Python

Скрипт использует только стандартную библиотеку. Общая установка venv — как у остальных калькуляторов (`python/venv`).

---

## 10. Деплой изменений

### Backend

```bash
cd /var/www/BZRMarketis/backend
php artisan config:clear
php artisan route:clear
```

### Frontend

```bash
cd /var/www/BZRMarketis/frontend
npm run build
pm2 restart marketis
```

### Python

При изменении только `gtm_calculator.py` пересборка фронта не нужна.

---

## 11. Как добавить на другую страницу

```html
<div data-calculator="gtm"></div>
```

Либо slug/id в `DEFAULT_CALCULATORS`, либо прямой импорт `GtmCalculator`.

---

## 12. Диагностика

| Симптом | Возможная причина | Решение |
|---------|-------------------|---------|
| «Калькулятор временно недоступен» | Нет Python/скрипта | Проверить `config/python.php` |
| 422 | Некорректные числа или `customers == 0` | Проверить конверсии и охват |
| Виджет не виден | Нет метки / неверный slug | `data-calculator="gtm"` или slug `go-to-market-strategy-62` / id `62` |

### Проверка цепочки

```bash
/var/www/BZRMarketis/python/venv/bin/python \
  /var/www/BZRMarketis/python/gtm_calculator.py --demo

curl -X POST "https://marketis.by/api/tools/gtm" \
  -H "Content-Type: application/json" -H "Accept: application/json" \
  -d '{"impressions":50000,"cr_to_lead":3,"cr_to_pay":8,"marketing_spend":4500,"item_price":150,"retention_rate":6,"coGS":20}'
```

### Автотесты

```bash
cd /var/www/BZRMarketis/backend && php artisan test --filter=GtmRouteTest
```

Файл UI-теста есть, но в `frontend/package.json` нет Jest и скрипта `test`, команда `npx jest` к проекту не подключена.

---

## 13. Связанные документы

- [project.md](./project.md) — обзор проекта
- [lfl-calculator.md](./lfl-calculator.md) — LFL, страница `lfl-analiz-63`
- [xyz-calculator.md](./xyz-calculator.md) — XYZ, страница `xyz-analiz-64`
- [../README.md](../README.md) — оглавление репозитория
