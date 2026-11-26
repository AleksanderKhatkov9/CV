# Статистика по Билбордам и Конструкциям

## Описание SQL запросов для аналитики

### 1. Подсчет количества конструкций по типам в РБ

**Назначение:** Получить общую статистику по всем типам конструкций в Республике Беларусь.

**Метрики:**
- `board_count` - количество уникальных конструкций
- `board_sides_count` - количество сторон (размещений)

```sql
EXPLAIN ANALYZE
SELECT 
    bt.title, 
    COUNT(DISTINCT b.id) AS board_count, 
    COUNT(bs.id) AS board_sides_count
FROM bzr_mediaspace.boards b
JOIN board_types bt ON bt.id = b.type_id
LEFT JOIN board_sides bs ON bs.board_id = b.id
WHERE bt.title IN (
    'Билборд', 'Брандмауэр', 'Видео билборд', 'Конструкция', 
    'Короб', 'Лайтпостер', 'Мегаборд', 'Настенник', 
    'Путепровод', 'Растяжка', 'Ситиборд', 'Указатель'
)
GROUP BY bt.id, bt.title;
```

**Оптимизация:**
- Используется `DISTINCT` для подсчета уникальных конструкций
- `LEFT JOIN` для включения конструкций без сторон
- Индексы: `board_types(id)`, `boards(type_id)`, `board_sides(board_id)`

---

### 2. Подсчет конструкций и сторон по операторам в РБ

**Назначение:** Статистика по операторам (клиентам) без привязки к городу.

**Метрики:**
- `count` - количество конструкций оператора
- `count_board_sides_city` - количество сторон оператора

```sql
EXPLAIN ANALYZE
SELECT 
    cl.company_name,
    COUNT(DISTINCT b.id) AS count,
    COUNT(DISTINCT bs.id) AS count_board_sides_city
FROM boards b
JOIN clients cl ON cl.id = b.client_id
JOIN board_types bt ON bt.id = b.type_id
LEFT JOIN board_sides bs ON bs.board_id = b.id
WHERE cl.company_name IN (
    'А2-реклама', 'Адверком', 'Ай Ди Про', 'Белвнешреклама'
)
AND cl.deleted_at IS NULL
AND bt.title IN (
    'Билборд', 'Брандмауэр', 'Видео билборд', 'Конструкция', 
    'Короб', 'Лайтпостер', 'Мегаборд', 'Настенник', 
    'Путепровод', 'Растяжка', 'Ситиборд', 'Указатель'
)
GROUP BY cl.company_name;
```

**Альтернативный вариант (с ID типов вместо названий):**

```sql
SELECT 
    cl.company_name,
    COUNT(DISTINCT b.id) AS count,
    COUNT(DISTINCT bs.id) AS count_board_sides_city
FROM boards b
JOIN clients cl ON cl.id = b.client_id
JOIN board_types bt ON bt.id = b.type_id
LEFT JOIN board_sides bs ON bs.board_id = b.id
WHERE cl.company_name IN (
    'А2-реклама', 'Адверком', 'Ай Ди Про', 'Белвнешреклама'
)
AND b.type_id IN (1,2,3,4,5,6,7,8,9,10,11,12)
AND cl.deleted_at IS NULL
GROUP BY cl.company_name;
```

**Оптимизация:**
- Проверка `cl.deleted_at IS NULL` для исключения удаленных операторов
- Индексы: `clients(id, deleted_at)`, `boards(client_id, type_id)`

---

### 3. Подсчет конструкций и сторон по типам в городе

**Назначение:** Статистика по типам конструкций в конкретном городе (Минск, city_id=219).

**Метрики:**
- `count` - количество конструкций типа в городе
- `count_board_sides` - количество сторон типа в городе

```sql
EXPLAIN ANALYZE
SELECT 
    bt.title,
    c.name AS city,
    COUNT(DISTINCT b.id) AS count,
    COUNT(DISTINCT bs.id) AS count_board_sides
FROM boards b
JOIN clients cl ON cl.id = b.client_id
JOIN cities c ON c.id = b.city_id
JOIN board_types bt ON bt.id = b.type_id
LEFT JOIN board_sides bs ON bs.board_id = b.id
WHERE b.city_id = 219
AND cl.company_name IN (
    'А2-реклама', 'Адверком', 'Ай Ди Про', 'Белвнешреклама'
)
AND b.type_id IN (1,2,3,4,5,6,7,8,9,10,11,12)
GROUP BY bt.title, c.name;
```

**Оптимизация:**
- Фильтр по `city_id` в WHERE для ранней фильтрации
- Индексы: `boards(city_id, type_id)`, `cities(id)`

---

### 4. Подсчет конструкций и сторон по операторам в городе

**Назначение:** Детальная статистика по операторам в конкретном городе.

**Метрики:**
- `count_boards` - количество конструкций оператора в городе
- `count_board_sides` - количество сторон оператора в городе

```sql
SELECT 
    c.name AS name,
    cl.company_name,
    COUNT(DISTINCT b.id) AS count_boards,
    COUNT(bs.id) AS count_board_sides
FROM boards b
INNER JOIN cities c ON c.id = b.city_id
INNER JOIN clients cl ON cl.id = b.client_id
LEFT JOIN board_sides bs ON bs.board_id = b.id
WHERE b.city_id = 219
AND cl.company_name IN (
    'А2-реклама', 'Адверком', 'Ай Ди Про', 'Белвнешреклама'
)
AND b.type_id IN (1,2,3,4,5,6,7,8,9,10,11,12)
GROUP BY c.name, cl.company_name
ORDER BY cl.company_name;
```

**Оптимизация:**
- `INNER JOIN` для исключения NULL значений
- `ORDER BY` для сортировки результатов
- Индексы: `boards(city_id, client_id, type_id)`

---

## Рекомендуемые индексы

```sql
-- Основные индексы для оптимизации
CREATE INDEX idx_boards_type_id ON boards(type_id);
CREATE INDEX idx_boards_client_id ON boards(client_id);
CREATE INDEX idx_boards_city_id ON boards(city_id);
CREATE INDEX idx_boards_city_client_type ON boards(city_id, client_id, type_id);
CREATE INDEX idx_board_sides_board_id ON board_sides(board_id);
CREATE INDEX idx_clients_deleted_at ON clients(deleted_at);
CREATE INDEX idx_board_types_id ON board_types(id);
```

---

## Проблемы в текущей реализации

1. **N+1 запросы** - циклы с запросами внутри
2. **Дублирование логики** - одна и та же фильтрация повторяется 4+ раза
3. **Неэффективные проверки** - использование `strpos()` для проверки "all"
4. **Отсутствие кэширования** - результаты не кэшируются
5. **Нет пагинации** - все результаты загружаются в память

---

## Рекомендации по оптимизации

1. Использовать один параметризованный метод вместо 4 похожих
2. Кэшировать результаты на 1 час
3. Добавить пагинацию для больших наборов данных
4. Использовать Eloquent с `select()` и `groupBy()`
5. Добавить логирование медленных запросов
