# Тестирование BZRMediaSpace

Этот документ предлагает набор тестов для проекта с приоритизацией: что покрыть в первую очередь, чтобы снизить риск регрессий.

## Цели тестирования

- Защитить критический путь: оформление заказа.
- Проверить генерацию презентаций и выгрузок (PDF/Excel).
- Контролировать доступы (auth/admin/Nova).
- Снизить риск поломок при рефакторинге архитектуры.

## Рекомендуемая структура тестов

- `tests/Feature` - HTTP/роутинг/доступ/интеграционные сценарии.
- `tests/Unit` - небольшие изолированные классы.
- `tests/Integration` (опционально) - сервисы с БД, но без HTTP.

## Приоритет 1: критические Feature-тесты

### 1) Checkout flow (`POST /form/checkout`)

- Успешное создание заказа с валидными данными.
- Ошибка валидации при некорректных полях.
- Проверка, что создаются связанные элементы заказа (`orderables`).
- Проверка, что срабатывают события `OrderCreated` и `UserPresentationCreated`.
- Проверка ответа: редирект назад + `checkout_success` в сессии.

### 2) Доступность публичных маршрутов

- `GET /` -> `200`.
- `GET /blog` -> `200`.
- `GET /news` -> `200`.
- `GET /{map_type}` -> `200` для разрешенных значений и `404` для невалидных.

### 3) Скачивание презентации

- `GET /{id}` с валидным id-временем в допустимом интервале -> файл отдается.
- Просроченный id (старше `orders.presentations.link_availability`) -> страница недоступности.
- Невалидный id -> `404`.

### 4) Admin маршруты

- Гость на `admin/orders/{order}/download-pdf` -> редирект на login.
- Авторизованный не-админ -> `403`.
- Админ -> `200` и корректный ответ на download endpoints.

## Приоритет 2: сервисные и доменные тесты

### `OrderService`

- `create()`:
  - создает `orders`;
  - корректно прикрепляет связи;
  - выполняется в транзакции (при исключении откат).
- `update()`:
  - обновляет поля заказа;
  - корректно `sync()` всех связей.

### `OrderPresentationService`

- `generatePdf()` сохраняет файл в нужный путь и возвращает результат.
- `generatePdfBzr()` аналогично.
- `generateExcel()` формирует ожидаемые листы (`Наружная реклама`, `Газеты`, `Метро` и т.д.).

### Observer/Events

- `OrderObserver` помечает заказ как просмотренный при просмотре в Nova.
- Проверка dispatch событий через `Event::fake()` / `Event::assertDispatched()`.

## Приоритет 3: Nova-тесты

- Доступ к `/admin` только для разрешенных пользователей.
- Видимость и базовые операции ресурсов:
  - `Order`, `Client`, `OrderStatistic`, `User`.
- Проверка custom actions/filters:
  - `UpdateOrderStatistic`,
  - `UpdateBoardStatistic`,
  - `OrderStatus` filter.

## Приоритет 4: инфраструктурные проверки

- Smoke-проверка деплоя после релиза:
  - приложение открывается;
  - миграции применены;
  - очереди работают;
  - экспорт PDF/Excel доступен.
- Команда health-check (можно добавить artisan command).

## Технические рекомендации по реализации

### База данных

- Для Feature-тестов использовать `RefreshDatabase`.
- Для тяжелых интеграционных тестов - отдельную тестовую БД.

### Файлы и хранилище

- Использовать `Storage::fake('local')` для проверки генерации файлов.
- Проверять факт записи и имя файла.

### События/очереди

- `Event::fake()` и `Queue::fake()` для детерминированных тестов.

### Фабрики

- Расширить/добавить factories для:
  - `Order`,
  - `Client`,
  - `Board/BoardSide`,
  - `User/UserRole`.

## Пример минимального набора тестов на старт

1. `CheckoutCreatesOrderTest`
2. `CheckoutValidationTest`
3. `PresentationDownloadAvailabilityTest`
4. `AdminOrderDownloadAccessTest`
5. `OrderServiceTransactionTest`
6. `OrderPresentationPdfTest`

## CI-пайплайн (рекомендуемый)

- `composer install --no-interaction`
- `php artisan key:generate`
- `php artisan test --testsuite=Feature`
- `php artisan test --testsuite=Unit`

## План внедрения тестов (2 недели)

### Неделя 1

- Покрыть checkout + маршруты + доступы.
- Добавить базовые factories и фикстуры.

### Неделя 2

- Покрыть `OrderService` и `OrderPresentationService`.
- Добавить smoke-тесты для админских download-эндпоинтов.

## Критерий готовности

- Все P1-тесты зеленые.
- Есть автозапуск тестов перед релизом.
- Любое изменение checkout/exports сопровождается тестом.
