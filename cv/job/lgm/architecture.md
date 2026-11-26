# Архитектурные принципы и паттерны в BZRMediaSpace

Документ фиксирует, какие архитектурные принципы и паттерны уже используются в проекте, и какие стоит усилить.

## 1) Общая архитектурная модель

Проект реализован как Laravel-монолит со слоями:

- Presentation: `routes/*`, `app/Http/Controllers/*`, `resources/views/*`
- Application: `app/Services/*`
- Domain/Data: `app/Models/*`, связи Eloquent, таблицы БД
- Infrastructure: очереди/Horizon, Deployer, Supervisor, файловое хранилище

Это соответствует подходу **Layered Architecture** (слоистая архитектура).

## 2) Принципы проектирования (что уже есть)

### SRP (Single Responsibility)

- Контроллер `Frontend\OrderController` делегирует создание заказа и генерацию файлов в сервисы (`OrderService`, `OrderPresentationService`), а не делает все сам.
- Сервис `OrderService` отвечает за сценарий создания/обновления заказа и транзакцию.
- Сервис `OrderPresentationService` отвечает за генерацию PDF/Excel.

### OCP (Open/Closed) - частично

- Через отдельные сервисы и классы Nova функционал можно расширять без изменения роутов и базового фреймворка.
- Но в некоторых местах изменения по новым типам сущностей потребуют правки существующих больших методов.

### DIP (Dependency Inversion) - частично

- Есть DI через контейнер Laravel (внедрение сервисов в контроллеры).
- Есть интерфейс `OrderNovaInterface`, реализуемый `OrderNovaService`.
- При этом часть вызовов остается статической (`OrderNovaService::getDataOrder`) и завязана на конкретный класс.

### KISS / Pragmatic Design

- Код ориентирован на быстрые бизнес-сценарии (заказ, выгрузка, админка), без избыточной абстракции.

## 3) Используемые паттерны (фактически)

### MVC

- Стандартный для Laravel паттерн: routes -> controller -> model/view.

### Service Layer

- Бизнес-операции вынесены в сервисы (`OrderService`, `OrderPresentationService`, `OrderNovaService`).

### Observer

- `OrderObserver` реагирует на событие получения заказа в Nova и помечает запись как просмотренную.

### Event-Driven подход (Domain Events)

- Используются события `OrderCreated`, `UserPresentationCreated` для декомпозиции действий после создания заказа.

### Template Method / Pipeline (framework-level)

- Deployer-сценарий (`deploy.php`) задает последовательный пайплайн шагов деплоя.

### Facade (Laravel)

- Используются `DB`, `Storage`, `Route`, `Nova` как фасады инфраструктурных сервисов.

## 4) Где архитектура требует усиления

### 4.1 Большие "god-like" сервисы

- `OrderNovaService` содержит много неоднородной логики (агрегации, SQL, JSON, Session, Storage, обновление диаграмм).
- Это усложняет тестирование и поддержку.

Рекомендуется:

- разделить на узкие сервисы:
  - `OrderStatisticsQueryService`
  - `BoardStatisticsQueryService`
  - `DiagramService`
  - `NovaReportFormatter`

### 4.2 Смешение обязанностей в контроллере заказа

- В `OrderController::store` одновременно: создание заказа, генерация двух PDF, диспатч событий, сбор данных для Nova.

Рекомендуется:

- вынести orchestration в `CheckoutService` или job-chain;
- тяжелые операции (PDF/Excel) отправлять в очередь.

### 4.3 Интерфейсы используются непоследовательно

- Есть `OrderNovaInterface`, но присутствуют статические вызовы конкретного сервиса.

Рекомендуется:

- перейти на инъекцию интерфейса в зависимости;
- минимизировать static-вызовы в бизнес-логике.

### 4.4 Низкая формализация доменных контрактов

- Передача "сырых" массивов между слоями повышает риск ошибок.

Рекомендуется:

- ввести DTO/Value Objects для операций checkout, report filters, export payload.

## 5) Целевые принципы для развития проекта

1. **Controller Thin**: в контроллере только прием запроса и ответ.
2. **Service Focused**: один сервис - одна бизнес-роль.
3. **Explicit Contracts**: интерфейсы + DTO на границах.
4. **Async by Default**: тяжелые операции через очередь.
5. **Test First for Critical Flow**: checkout, exports, admin actions.

## 6) Минимальный roadmap (без полного rewrite)

1. Добавить Feature-тесты на критические маршруты и checkout.
2. Разделить `OrderNovaService` на 2-4 независимых сервиса.
3. Перевести генерацию презентаций в queued jobs.
4. Внедрить DTO для `OrderService::create`.
5. Убрать статические вызовы сервисов в контроллерах.

## 7) Итог

Проект уже использует важные паттерны (MVC, Service Layer, Observer, Events), но архитектура местами смешивает ответственности.
Оптимальный путь - **эволюционный рефакторинг по модулям**, а не полный rewrite.
