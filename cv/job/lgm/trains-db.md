# Электрички: что улучшить в проектировании БД

Источник правки — Excel `storage/app/public/trains/{маршрут}/info.xlsx`.
Рабочие данные — таблицы. Карта, заказы и презентации читают только базу.

Сейчас это одна таблица `route_trains`. Парсер (`TrainParser`) на каждую станцию пишет строку и в эту же строку кладёт всю линию маршрута.

## Что не так

1. **Линия продублирована на каждой станции.** Колонка «Координаты станции» пишется в `coordinates` и ещё раз, все строки файла через `;`, в `coordinates_lines`. Для длинного маршрута поле уже расширяли со `string` до `text` (`2026_10_08_174500_change_route_trains_coordinates_lines_to_text`). На карту `YandexMapService` отдаёт эту строку с каждой точкой.

2. **Маршрута как сущности нет.** Имя папки (`Минск Барановичи Брест`) в базу не попадает. `name_road` всегда зашит как `поезд`. Линия на карте строится по оператору: один клиент — одна полилиния из всех его станций (`line_train.js` пропускает повторного клиента).

3. **Два носителя на одной станции затирают друг друга.** `RouteTrain::makeID()` собирает id из координат и `client_id`. Повторный импорт с теми же координатами обновляет одну запись.

4. **В заказе и на карте смешаны носитель и геометрия.** `orders` связан с `route_trains` через `orderables`. В ту же строку записана линия всего маршрута, хотя в заказ кладут конкретный носитель.

## Как хранить

Один файл Excel — один маршрут. Имя папки — название электрички. Координата станции хранится один раз. Линию в базе не хранить: карта собирает её из точек с `on_line = 1` по полю `sort`.

Колонка «На линии»:

- `да` — точка входит в полилинию;
- `нет` — ещё один носитель на той же станции, на линию не влияет.

Если линия по станциям не нужна, колонку «На линии» убирают и полилинию не строят. Координаты остаются только точкой носителя.

Отдельной колонки «Координаты линии» в Excel нет.

## Диаграмма

Целевая схема. `clients`, `orders` и `orderables` уже есть. `train_routes` — новая таблица. `route_trains` остаётся носителем для заказа, из неё уходят `coordinates_lines` и `name_road`.

```mermaid
erDiagram
    CLIENTS ||--o{ TRAIN_ROUTES : "оператор"
    CLIENTS ||--o{ ROUTE_TRAINS : "оператор"
    TRAIN_ROUTES ||--|{ ROUTE_TRAINS : "носители"
    ROUTE_TRAINS ||--o{ ROUTE_TRAIN_IMAGES : "фото"
    ORDERS ||--o{ ORDERABLES : "состав"
    ROUTE_TRAINS ||--o{ ORDERABLES : "носитель в заказе"

    CLIENTS {
        bigint id PK
        varchar company_name
        timestamp deleted_at
    }

    TRAIN_ROUTES {
        bigint id PK
        bigint client_id FK
        varchar name
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    ROUTE_TRAINS {
        bigint id PK
        bigint train_route_id FK
        bigint client_id FK
        int sort
        boolean on_line
        varchar coordinates
        varchar station
        varchar type
        varchar size
        varchar material
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    ROUTE_TRAIN_IMAGES {
        bigint id PK
        bigint route_train_id FK
        varchar path
        varchar type
    }

    ORDERS {
        bigint id PK
    }

    ORDERABLES {
        bigint order_id FK
        bigint orderable_id FK
        varchar orderable_type
    }
```

Связь `orderables` полиморфная: для электрички `orderable_type` = `RouteTrain`, `orderable_id` = `route_trains.id`. В заказ попадает носитель, не маршрут.

Уникальность: `train_routes (client_id, name)`, `route_trains (train_route_id, coordinates, station, type, size)`.

## Таблицы

Заказ по-прежнему ссылается на носитель (`RouteTrain`), не на маршрут.

### `train_routes`

Одна электричка.

| Поле | Тип | Смысл |
|---|---|---|
| `id` | bigint, PK | |
| `client_id` | FK → `clients.id` | оператор из первой колонки Excel |
| `name` | string | имя папки, «Минск Барановичи Брест» |
| `created_at`, `updated_at` | timestamp | |
| `deleted_at` | timestamp, null | папку убрали |

Уникальность: `(client_id, name)`.

### `route_trains`

Один носитель. Это то, что кликают на карте и кладут в заказ.

| Поле | Тип | Смысл |
|---|---|---|
| `id` | bigint, PK | автоинкремент, не сборка из координат |
| `train_route_id` | FK → `train_routes.id`, cascade | электричка |
| `client_id` | FK → `clients.id` | оператор, чтобы заказы не ходили через маршрут |
| `sort` | unsigned int | номер строки в Excel |
| `on_line` | boolean | колонка «На линии» |
| `coordinates` | string | одна точка, `53.890,27.555` |
| `station` | string, null | |
| `type` | string, null | |
| `size` | string, null | |
| `material` | string, null | |
| `created_at`, `updated_at` | timestamp | |
| `deleted_at` | timestamp, null | строки, которых больше нет в файле |

Уникальность повторного импорта: `(train_route_id, coordinates, station, type, size)`.

Индекс для карты: `(train_route_id, on_line, sort)`.

Убрать поля `coordinates_lines` и `name_road`.

Линия для карты:

```sql
SELECT coordinates
FROM route_trains
WHERE train_route_id = ? AND on_line = 1 AND deleted_at IS NULL
ORDER BY sort
```

### `route_train_images`

Без изменений: `route_train_id`, `path`, `type` (`photo` или `map`). Картинка на носителе, не на маршруте. Имена файлов те же: `{lat}_{lon}_photo.jpg`, `{lat}_{lon}_map.jpg`.

## Excel

`trains/Минск Барановичи Брест/info.xlsx`

| Оператор | Координаты | Станция | На линии | Тип | Размер | Материал | Описание |
|---|---|---|---|---|---|---|---|
| БЖД | 53.890,27.555 | Минск-Пассажирский | да | Лайтбокс | 1.2x1.8 | пластик | зал |
| БЖД | 53.132,26.013 | Барановичи | да | Ситиборд | 1.2x1.8 | металл | платформа |
| БЖД | 53.132,26.013 | Барановичи | нет | Лайтбокс | 0.6x0.9 | пластик | касса |
| БЖД | 52.097,23.688 | Брест | да | Лайтбокс | 1.2x1.8 | пластик | зал |

Вторая колонка — единственные координаты. В Барановичах на линии одна точка, носителей в таблице два.

## Как выглядят строки

Тот же файл после импорта. `client_id = 12` — это «БЖД» в `clients`. Служебные `created_at`, `updated_at`, `deleted_at` в примере не показаны: у живых строк `deleted_at` пустой.

### `train_routes`

| id | client_id | name |
|---|---|---|
| 1 | 12 | Минск Барановичи Брест |

### `route_trains`

Колонок `coordinates_lines` и `name_road` нет. У Барановичей две строки с одними координатами и разными `id`.

| id | train_route_id | client_id | sort | on_line | coordinates | station | type | size | material |
|---|---|---|---|---|---|---|---|---|---|
| 101 | 1 | 12 | 1 | 1 | 53.890,27.555 | Минск-Пассажирский | Лайтбокс | 1.2x1.8 | пластик |
| 102 | 1 | 12 | 2 | 1 | 53.132,26.013 | Барановичи | Ситиборд | 1.2x1.8 | металл |
| 103 | 1 | 12 | 3 | 0 | 53.132,26.013 | Барановичи | Лайтбокс | 0.6x0.9 | пластик |
| 104 | 1 | 12 | 4 | 1 | 52.097,23.688 | Брест | Лайтбокс | 1.2x1.8 | пластик |

Линия маршрута `1` — строки 101, 102, 104. Строка 103 на карте есть как носитель, в полилинию не входит.

### `route_train_images`

| id | route_train_id | path | type |
|---|---|---|---|
| 501 | 101 | trains/Минск Барановичи Брест/53-890_27-555_photo.jpg | photo |
| 502 | 101 | trains/Минск Барановичи Брест/53-890_27-555_map.jpg | map |

В `orderables` для заказа попадает `orderable_id = 101` (или 102, 103, 104), не `train_routes.id`.

## Что меняется в коде вместе со схемой

- `TrainParser` пишет маршрут и носители, не склеивает `coordinates_lines`.
- `YandexMapService` отдаёт точки маршрута по `sort`, полилинию собирает из `on_line`.
- `line_train.js` рисует линию на маршрут, а не на оператора.
- `RouteTrain::makeID()` для новых записей не используется.
