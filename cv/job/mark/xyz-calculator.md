# Калькулятор XYZ-анализа

**Дата:** 22.09.2026  
**Проект:** BZRMarketis  
**Страница:** https://marketis.by/glossary/xyz-analiz-64

---

## 1. Назначение

**XYZ-анализ** — виджет стабильности спроса по SKU. По рядам продаж считает коэффициент вариации и относит товар к категории X, Y или Z.

Пользователь вводит:

- список товаров: название и продажи за четыре периода;
- порог X (`limit_x`, по умолчанию 0.10);
- порог Y (`limit_y`, по умолчанию 0.25).

Калькулятор возвращает по каждому товару сумму, среднее, CV и категорию, плюс счётчики X/Y/Z, `interpretation` и `insight_level` (`success` / `warning`).

Расчёт выполняет `python/xyz_analyzer.py`. Фронтенд шлёт JSON в Laravel, Laravel запускает скрипт.

Другие калькуляторы — на своих терминах: [gtm-calculator.md](./gtm-calculator.md) (`go-to-market-strategy-62`), [lfl-calculator.md](./lfl-calculator.md) (`lfl-analiz-63`).

---

## 2. Архитектура

```
Пользователь (браузер)
        │
        ▼
Next.js — XyzCalculator.js
        │  POST /api/tools/xyz
        ▼
Laravel — XyzController.php
        │  Process::timeout(30), --payload JSON
        ▼
Python — xyz_analyzer.py
        │
        ▼
JSON-ответ → фронтенд
```

Классы `Run*Calculator` лежат в `backend/app/Console/` (namespace `App\Console\Commands`). `App\Console\Kernel` подключает только каталог `app/Console/Commands`, его в репозитории нет, поэтому `php artisan python:xyz` не зарегистрирован. Демо — `xyz_analyzer.py --demo`.

### Стек

| Слой | Технология | Файл |
|------|------------|------|
| UI | React / Next.js 12 | `frontend/components/Glossary/XyzCalculator.js` |
| Стили | Sass | `frontend/styles/glossary.scss` |
| API | Laravel 10 | `backend/app/Http/Controllers/Backend/Tools/XyzController.php` |
| Расчёт | Python 3.11 | `python/xyz_analyzer.py` |
| Конфиг | Laravel config | `backend/config/python.php` |
| Тесты API | PHPUnit | `backend/tests/Feature/XyzRouteTest.php` |
| Тесты UI | файл под Jest, раннер не подключён | `frontend/components/Glossary/XyzCalculator.test.js` |

---

## 3. Правило категории

Для каждого товара считается выборочное стандартное отклонение и `CV = std / mean`.

| Условие | Категория |
|---------|-----------|
| среднее ≤ 0 или CV > порога Y | Z |
| CV ≤ порога X | X |
| иначе | Y |

Порог X должен быть больше 0 и меньше порога Y, порог Y — меньше 1. У всех товаров одинаковое число периодов, минимум два. Продажи не отрицательные.

`insight_level`: `warning`, если Z больше X; `success`, если X не меньше суммы Y и Z; иначе `warning`.

---

## 4. API

```
POST /api/tools/xyz
```

```json
{
  "limit_x": 0.10,
  "limit_y": 0.25,
  "products": [
    {"name": "Хлеб", "sales": [500, 520, 490, 510]}
  ]
}
```

`limit_x` и `limit_y` необязательны. В UI всегда уходят четыре числа продаж на товар.

| Код | Причина |
|-----|---------|
| 422 | Ошибка валидации Laravel или ошибка скрипта |
| 503 | Нет Python или `xyz_analyzer.py` |

```bash
curl -X POST "https://marketis.by/api/tools/xyz" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"limit_x":0.10,"limit_y":0.25,"products":[{"name":"Хлеб","sales":[500,520,490,510]}]}'
```

---

## 5. Фронтенд

Метка:

```html
<div data-calculator="xyz"></div>
```

Если меток нет, `withCalculatorPlaceholders` добавляет `xyz` для slug `xyz-analiz-64` или id `64`.

Запрос: `POST ${NEXT_PUBLIC_API_URL}/tools/xyz`. Если переменная не задана, компонент подставляет `https://marketis.tech/api`. В `frontend/.env.local` этого репозитория указан `https://marketis.by/api`.

---

## 6. Проверка

```bash
/var/www/BZRMarketis/python/venv/bin/python \
  /var/www/BZRMarketis/python/xyz_analyzer.py --demo

cd /var/www/BZRMarketis/backend && php artisan test --filter=XyzRouteTest
```

Файл UI-теста есть, но в `frontend/package.json` нет Jest и скрипта `test`.

После правки только `.py` пересборка фронта не нужна. После правки JS:

```bash
cd /var/www/BZRMarketis/frontend
npm run build
pm2 restart marketis
```

---

## 7. Связанные документы

- [project.md](./project.md)
- [gtm-calculator.md](./gtm-calculator.md)
- [lfl-calculator.md](./lfl-calculator.md)
- [../README.md](../README.md)
