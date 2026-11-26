# ERD диаграмма БД (на примере таблиц)

Источник: `dump/bzr_mediaspace.sql`.

Ниже визуализация структуры БД через таблицы (с полями PK/FK) и связями между ними.

```mermaid
erDiagram
    USER_ROLES {
        bigint id PK
        varchar name
    }

    USERS {
        bigint id PK
        bigint user_role_id FK
        varchar name
        varchar email
    }

    CLIENTS {
        bigint id PK
        varchar title
    }

    CITIES {
        bigint id PK
        varchar name
    }

    BOARD_TYPES {
        bigint id PK
        varchar title
    }

    BOARDS {
        bigint id PK
        bigint client_id FK
        bigint city_id FK
        bigint type_id FK
        varchar address
    }

    BOARD_SIDE_TITLES {
        bigint id PK
        varchar title
    }

    BOARD_SIDE_MATERIALS {
        bigint id PK
        varchar title
    }

    BOARD_SIDES {
        bigint id PK
        bigint board_id FK
        bigint title_id FK
        bigint material_id FK
        decimal side_price
    }

    BOARD_SIDE_IMAGES {
        bigint id PK
        bigint board_side_id FK
        varchar image
    }

    NEWSPAPERS {
        bigint id PK
        bigint client_id FK
        bigint city_id FK
        varchar title
    }

    NEWSPAPER_EDITIONS {
        bigint id PK
        bigint newspaper_id FK
        varchar edition_name
    }

    RADIOS {
        bigint id PK
        bigint client_id FK
        bigint city_id FK
        varchar title
    }

    ELEVATORS {
        bigint id PK
        bigint client_id FK
        bigint city_id FK
        varchar title
    }

    ENTRANCES {
        bigint id PK
        bigint client_id FK
        bigint city_id FK
        varchar title
    }

    INDOOR_TYPES {
        bigint id PK
        varchar title
    }

    INDOORS {
        bigint id PK
        bigint client_id FK
        bigint city_id FK
        bigint type_id FK
        varchar title
    }

    INDOOR_SIDE_TITLES {
        bigint id PK
        varchar title
    }

    INDOOR_SIDES {
        bigint id PK
        bigint indoor_id FK
        bigint title_id FK
        decimal side_price
    }

    INDOOR_SIDE_IMAGES {
        bigint id PK
        bigint indoor_side_id FK
        varchar image
    }

    ROUTE_METROS {
        bigint id PK
        bigint client_id FK
        varchar title
    }

    ROUTE_METRO_IMAGES {
        bigint id PK
        bigint route_metro_id FK
        varchar image
    }

    ROUTE_TRAINS {
        bigint id PK
        bigint client_id FK
        varchar title
    }

    ROUTE_TRAIN_IMAGES {
        bigint id PK
        bigint route_train_id FK
        varchar image
    }

    ROUTE_BUSES {
        bigint id PK
        bigint client_id FK
        varchar title
    }

    ROUTE_BUS_IMAGES {
        bigint id PK
        bigint route_bus_id FK
        varchar image
    }

    ORDERS {
        bigint id PK
        varchar contact_name
        varchar phone
        datetime created_at
    }

    ORDERABLES {
        bigint id PK
        bigint order_id FK
        bigint orderable_id
        varchar orderable_type
    }

    ORDER_STATISTICS {
        bigint id PK
        bigint order_id FK
        bigint client_id FK
        bigint city_id FK
        bigint type_id FK
        int count
    }

    USER_ROLES ||--o{ USERS : user_role_id

    CLIENTS ||--o{ BOARDS : client_id
    CITIES ||--o{ BOARDS : city_id
    BOARD_TYPES ||--o{ BOARDS : type_id

    BOARDS ||--o{ BOARD_SIDES : board_id
    BOARD_SIDE_TITLES ||--o{ BOARD_SIDES : title_id
    BOARD_SIDE_MATERIALS ||--o{ BOARD_SIDES : material_id
    BOARD_SIDES ||--o{ BOARD_SIDE_IMAGES : board_side_id

    CLIENTS ||--o{ NEWSPAPERS : client_id
    CITIES ||--o{ NEWSPAPERS : city_id
    NEWSPAPERS ||--o{ NEWSPAPER_EDITIONS : newspaper_id

    CLIENTS ||--o{ RADIOS : client_id
    CITIES ||--o{ RADIOS : city_id

    CLIENTS ||--o{ ELEVATORS : client_id
    CITIES ||--o{ ELEVATORS : city_id

    CLIENTS ||--o{ ENTRANCES : client_id
    CITIES ||--o{ ENTRANCES : city_id

    CLIENTS ||--o{ INDOORS : client_id
    CITIES ||--o{ INDOORS : city_id
    INDOOR_TYPES ||--o{ INDOORS : type_id
    INDOORS ||--o{ INDOOR_SIDES : indoor_id
    INDOOR_SIDE_TITLES ||--o{ INDOOR_SIDES : title_id
    INDOOR_SIDES ||--o{ INDOOR_SIDE_IMAGES : indoor_side_id

    CLIENTS ||--o{ ROUTE_METROS : client_id
    ROUTE_METROS ||--o{ ROUTE_METRO_IMAGES : route_metro_id

    CLIENTS ||--o{ ROUTE_TRAINS : client_id
    ROUTE_TRAINS ||--o{ ROUTE_TRAIN_IMAGES : route_train_id

    CLIENTS ||--o{ ROUTE_BUSES : client_id
    ROUTE_BUSES ||--o{ ROUTE_BUS_IMAGES : route_bus_id

    ORDERS ||--o{ ORDERABLES : order_id
    ORDERS ||--o{ ORDER_STATISTICS : order_id
    CLIENTS ||--o{ ORDER_STATISTICS : client_id
    CITIES ||--o{ ORDER_STATISTICS : city_id
    BOARD_TYPES ||--o{ ORDER_STATISTICS : type_id
```

## Визуальная схема таблиц

![ERD LGM database](./database-erd.svg)

## Примечания

- Это ERD “на примере таблиц”: показаны основные сущности, ключевые поля и связи.
- Для `orderables` используется полиморфная связь (`orderable_id` + `orderable_type`), поэтому прямой FK к одной таблице отсутствует.
- В дампе `orders` не содержит FK на `clients/cities/board_types`, поэтому эти связи не отображены как физические.
