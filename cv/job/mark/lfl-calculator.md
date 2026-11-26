# Калькулятор LFL (like-for-like)

**Дата:** 17.09.2026  
**Проект:** BZRMarketis  
**Страница:** https://marketis.by/glossary/lfl-analiz-63

---

## 1. Назначение

**Калькулятор LFL** — интерактивный виджет сопоставимого роста сети магазинов (like-for-like): отделяет органический рост действующих точек от эффекта новых филиалов, считает рост выручки, трафика и среднего чека, опционально раскладывает структуру чеков (KVI / промо / стандарт).

Пользователь вводит (UI):

- список **магазинов** (название, выручка и чеки прошлого/текущего года);
- флаг **«новая точка»** (не входит в LFL).

API дополнительно принимает:

- **`kvi_list`** — список KVI SKU;
- **`receipts`** по магазину — сырые чеки для декомпозиции корзин.

Калькулятор возвращает:

- валовый рост выручки сети;
- LFL-рост выручки, трафика и среднего чека;
- флаг аномалии (`lfl_anomaly_detected`);
- выводы по сети и трафику;
- отчёты по магазинам (если переданы чеки);
- `interpretation`, `insight_level`.

Расчёт выполняется **Python-скриптом** на сервере.

Другие калькуляторы — на своих терминах:

- [gtm-calculator.md](./gtm-calculator.md) — `/glossary/go-to-market-strategy-62`
- [xyz-calculator.md](./xyz-calculator.md) — `/glossary/xyz-analiz-64`

---

## 2. Архитектура

```
Пользователь (браузер)
        │
        ▼
Next.js — LflCalculator.js
        │  POST /api/tools/lfl
        ▼
Laravel — LflController.php
        │  Process::run(--payload JSON)
        ▼
Python — lfl_comprehensive_calculator.py
        │
        ▼
JSON-ответ → фронтенд → отображение результата
```

Классы `Run*Calculator` лежат в `backend/app/Console/` (namespace `App\Console\Commands`). `App\Console\Kernel` подключает только каталог `app/Console/Commands`, его в репозитории нет, поэтому `php artisan python:*` не зарегистрированы. Демо-запуск — прямой вызов скрипта с `--demo`. Сайт ходит в `POST /api/tools/…`, не в Artisan.

### Стек

| Слой | Технология | Файл |
|------|------------|------|
| UI | React / Next.js 12 | `frontend/components/Glossary/LflCalculator.js` |
| Стили | Sass | `frontend/styles/glossary.scss` |
| API | Laravel 10 | `backend/app/Http/Controllers/Backend/Tools/LflController.php` |
| Расчёт | Python 3.11 | `python/lfl_comprehensive_calculator.py` |
| Конфиг | Laravel config | `backend/config/python.php` |
| Тесты API | PHPUnit | `backend/tests/Feature/LflRouteTest.php` |
| Тесты UI | файл под Jest, раннер не подключён | `frontend/components/Glossary/LflCalculator.test.js` |

---

## 3. Структура файлов

```
BZRMarketis/
├── python/
│   ├── lfl_comprehensive_calculator.py
│   ├── venv/
│   └── .gitignore
├── backend/
│   ├── app/
│   │   ├── Console/RunLflCalculator.php
│   │   └── Http/Controllers/Backend/Tools/LflController.php
│   ├── config/python.php
│   ├── routes/api.php                  # POST /api/tools/lfl
│   └── tests/Feature/LflRouteTest.php
└── frontend/
    ├── components/Glossary/
    │   ├── LflCalculator.js
    │   └── LflCalculator.test.js
    ├── lib/parseContent.js             # метка data-calculator="lfl"
    ├── pages/glossary/[slug].js
    └── styles/glossary.scss
```

---

## 4. Формула расчёта

В LFL входят только магазины с прошлым годом и `is_new = false`.

```
Валовый рост %     = (Выручка_текущая_все − Выручка_прошлая_все) / Выручка_прошлая_все × 100
LFL выручка %      = (LFL_rev_curr − LFL_rev_past) / LFL_rev_past × 100
LFL трафик %       = (LFL_checks_curr − LFL_checks_past) / LFL_checks_past × 100
Средний чек past   = LFL_rev_past / LFL_checks_past
Средний чек curr   = LFL_rev_curr / LFL_checks_curr
LFL чек %          = (ticket_curr − ticket_past) / ticket_past × 100
Аномалия           = LFL_трафик < 0 И LFL_чек > 0
```

### Выводы по сети

| Условие | `network_conclusion` |
|---------|----------------------|
| LFL выручка > валовый рост | Зрелые точки эффективнее новых; масштабирование отстаёт |
| Иначе | Риск экстенсивного пути: рост за счёт новых филиалов |

### Структура чеков (если переданы `receipts`)

Каждый чек относится к одной категории:

| Категория | Условие |
|-----------|---------|
| KVI | Есть SKU из `kvi_list` и `promo_share_money` < 0.50 |
| Промо | `promo_share_money` ≥ 0.50 |
| Стандарт | Остальное |

При аномалии рекомендации зависят от доли промо (> 40%) и доли KVI (< 15%).

### Пример (демо)

Демо: 2 зрелых магазина + 1 новая точка → валовый рост ~34.42%, LFL выручка ~6.51%, LFL трафик ~−4.4%, LFL чек ~11.41%, `lfl_anomaly_detected: true`, `insight_level: warning`.

---

## 5. API

### Endpoint

```
POST /api/tools/lfl
```

### Тело запроса (минимальное, как UI)

```json
{
  "stores": [
    {
      "name": "Магазин_Минск_Центр",
      "past_revenue": 120000,
      "past_checks": 5000,
      "current_revenue": 127000,
      "current_checks": 4400,
      "is_new": false
    },
    {
      "name": "Магазин_Минск_Каменная_Горка",
      "past_revenue": 0,
      "past_checks": 0,
      "current_revenue": 60000,
      "current_checks": 2800,
      "is_new": true
    }
  ]
}
```

### Полный payload (с чеками, как в тестах/демо)

```json
{
  "kvi_list": ["Молоко_1л_МинскаяМарка", "Хлеб_Радзивилловский"],
  "stores": [
    {
      "name": "Магазин_Минск_Центр",
      "past_revenue": 120000,
      "past_checks": 5000,
      "current_revenue": 127000,
      "current_checks": 4400,
      "is_new": false,
      "receipts": [
        {
          "items": ["Молоко_1л_МинскаяМарка", "Батоны_Минск"],
          "promo_share_money": 0.05,
          "total_sum": 8.5
        }
      ]
    }
  ]
}
```

> Виджет `LflCalculator.js` **не отправляет** `kvi_list` и `receipts` — только агрегаты по магазинам. Декомпозиция чеков доступна через API / Python напрямую.

### Валидация (Laravel)

| Поле | Правила |
|------|---------|
| `stores` | обязательный массив, min: 1 |
| `stores.*.name` | required, string, max: 255 |
| `stores.*.current_revenue` | required, numeric, min: 0 |
| `stores.*.current_checks` | required, integer, min: 0 |
| `stores.*.past_revenue` | nullable, numeric, min: 0 |
| `stores.*.past_checks` | nullable, integer, min: 0 |
| `stores.*.is_new` | sometimes, boolean |
| `stores.*.receipts` | nullable, array |
| `stores.*.receipts.*.items` | required_with receipts, array, min: 1 |
| `stores.*.receipts.*.promo_share_money` | required_with, numeric, 0…1 |
| `stores.*.receipts.*.total_sum` | required_with, numeric, min: 0 |
| `kvi_list` | nullable, array of strings |

### Успешный ответ (200)

```json
{
  "gross_growth_percent": 34.42,
  "lfl_revenue_growth_percent": 6.51,
  "lfl_traffic_growth_percent": -4.4,
  "lfl_ticket_growth_percent": 11.41,
  "lfl_anomaly_detected": true,
  "network_conclusion": "Риск экстенсивного пути: ...",
  "traffic_conclusion": "Аномалия: LFL-трафик падает ...",
  "stores": [],
  "interpretation": "...",
  "insight_level": "warning"
}
```

Поле `stores` в ответе заполняется только для зрелых точек с переданными `receipts`.

### Ошибки

| Код | Причина |
|-----|---------|
| 422 | Валидация или ошибка скрипта (пустой список, дубли имён, нет данных) |
| 503 | Python / скрипт не найден |

### Пример curl

```bash
curl -X POST "https://marketis.by/api/tools/lfl" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"stores":[{"name":"A","past_revenue":100,"past_checks":10,"current_revenue":110,"current_checks":11,"is_new":false}]}'
```

---

## 6. Python-скрипт

### Путь

```
/var/www/BZRMarketis/python/lfl_comprehensive_calculator.py
```

### Запуск

```bash
# демо
/var/www/BZRMarketis/python/venv/bin/python \
  /var/www/BZRMarketis/python/lfl_comprehensive_calculator.py --demo

# произвольный JSON
/var/www/BZRMarketis/python/venv/bin/python \
  /var/www/BZRMarketis/python/lfl_comprehensive_calculator.py \
  --payload '{"stores":[...],"kvi_list":[...]}'
```

Laravel передаёт тот же `--payload`.

---

## 7. Laravel

### Контроллер

`LflController::calculate` — валидация → `Process::timeout(30)` с JSON payload → ответ скрипта.

### Маршрут

```php
Route::post('/tools/lfl', [LflController::class, 'calculate'])->name('tools.lfl');
```

### Artisan

Классы `Run*Calculator` лежат в `backend/app/Console/` (namespace `App\Console\Commands`). `App\Console\Kernel` подключает только каталог `app/Console/Commands`, его в репозитории нет, поэтому `php artisan python:*` не зарегистрированы. Демо-запуск — прямой вызов скрипта с `--demo`. Сайт ходит в `POST /api/tools/…`, не в Artisan.

---

## 8. Фронтенд

### Метка

```html
<div data-calculator="lfl"></div>
```

Автодобавление метки `lfl` для slug `lfl-analiz-63` или id `63` (`DEFAULT_CALCULATORS` в `frontend/lib/parseContent.js`).

### Компонент

`LflCalculator.js` — динамический список магазинов (добавить/удалить), чекбокс «новая точка», POST `/tools/lfl`. Если `NEXT_PUBLIC_API_URL` не задан, компонент подставляет `https://marketis.tech/api`. В `frontend/.env.local` этого репозитория указан `https://marketis.by/api`.

Результат: четыре метрики роста, `interpretation`, при наличии — рекомендации по магазинам из `result.stores`.

---

## 9–10. Python / деплой

Как у остальных калькуляторов: общий `python/venv`, при смене JS — `npm run build` + PM2, при смене только `.py` — пересборка фронта не нужна.

---

## 11. Как добавить на другую страницу

Метка `data-calculator="lfl"`, запись в `DEFAULT_CALCULATORS` или прямой импорт `LflCalculator`.

---

## 12. Диагностика

```bash
/var/www/BZRMarketis/python/venv/bin/python \
  /var/www/BZRMarketis/python/lfl_comprehensive_calculator.py --demo

cd /var/www/BZRMarketis/backend && php artisan test --filter=LflRouteTest
```

Файл UI-теста есть, но в `frontend/package.json` нет Jest и скрипта `test`, команда `npx jest` к проекту не подключена.


---

## 13. Связанные документы

- [project.md](./project.md)
- [gtm-calculator.md](./gtm-calculator.md)
- [xyz-calculator.md](./xyz-calculator.md)
- [../README.md](../README.md)
