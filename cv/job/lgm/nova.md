# Laravel Nova в BZRMediaSpace

Этот документ описывает, как работать с админ-панелью Laravel Nova в текущем проекте.

## Где что находится

- Конфиг Nova: `config/nova.php`
- Провайдер Nova: `app/Providers/NovaServiceProvider.php`
- Ресурсы Nova: `app/Nova/*`
- Actions: `app/Nova/Actions/*`
- Filters: `app/Nova/Filters/*`
- Кастомизация UI Nova:
  - `resources/views/vendor/nova/*`
  - `public/css/nova.css` (подключается через провайдер)
- Локальная копия Nova-пакета в проекте: `nova/`
- Кастомный Nova-компонент проекта: `nova-components/Order`

## Доступ к Nova

- Путь к панели: `/admin` (см. `config/nova.php`, параметр `path`).
- Роуты Nova регистрируются в `NovaServiceProvider` через `Nova::routes()`.
- Важно: Gate `viewNova` в `NovaServiceProvider` сейчас пустой список email.
  - В non-local окружении это обычно блокирует вход в Nova.
  - Для production/test добавьте разрешенные email или правило доступа по роли.

Пример (идея) для доступа только админам:

```php
Gate::define('viewNova', function ($user) {
    return $user->isAdmin();
});
```

## Запуск Nova локально

1. Установить зависимости:

```bash
composer install
npm install
```

2. Настроить `.env` и ключ приложения:

```bash
cp .env.example .env
php artisan key:generate
```

3. Поднять приложение:

```bash
php artisan migrate --seed
php artisan serve
npm run dev
```

4. Открыть:

```text
http://127.0.0.1:8000/admin
```

## Как добавить новый Resource

Создать:

```bash
php artisan nova:resource City
```

Файл появится в `app/Nova/City.php`. Обычно нужно:

- указать модель (`public static $model`);
- настроить поля в `fields()`;
- добавить поиск (`public static $search`);
- при необходимости определить сортировку через базовый `app/Nova/Resource.php`.

В проекте используется собственный базовый класс `App\Nova\Resource`:

- `public static int $priority` - порядок ресурсов в меню;
- `public static array $orderBy` - дефолтная сортировка на index.

## Порядок ресурсов в меню

В `NovaServiceProvider` включена сортировка:

- `Nova::sortResourcesBy(static fn($resource) => $resource::$priority ?? 9999);`

Поэтому для нового ресурса задавайте `public static int $priority`.
Меньше число -> выше в меню.

## Filters, Actions, Cards

### Filter

```bash
php artisan nova:filter OrderStatus
```

Подключается в `filters()` ресурса.

### Action

```bash
php artisan nova:action UpdateClients
```

Подключается в `actions()` ресурса.

### Card

```bash
php artisan nova:card vendor/name
```

Стандартная карточка подключается в `NovaServiceProvider::cards()`.

## Кастомизация интерфейса

В проекте уже подключены стили в `NovaServiceProvider`:

- `Nova::style('nova', asset('css/nova.css'));`
- `Nova::style('fontawesome', asset('/plugins/fontawesome-free/css/all.min.css'));`

Шаблоны Nova переопределены в `resources/views/vendor/nova/*` (logo, layout и др.).

## Практический workflow

1. Создать/изменить Resource в `app/Nova`.
2. Добавить нужные `fields`, `filters`, `actions`.
3. Проверить права доступа (`viewNova`, `authorizedTo*` в Resource).
4. Проверить отображение в `/admin`.
5. Прогнать smoke-check:
   - список сущностей;
   - создание/редактирование;
   - фильтры и actions;
   - кастомные кнопки/ссылки.

## Частые проблемы

- 403 на `/admin`:
  - не настроен Gate `viewNova` для текущего пользователя.
- Не видно ресурс в меню:
  - ресурс не создан в `app/Nova` или скрыт авторизацией;
  - `priority` слишком большой, ищите внизу списка.
- Ошибка в полях `asHtml()`:
  - проверьте HTML и данные модели на null/escape.
- Не применились стили Nova:
  - проверьте наличие `public/css/nova.css` и путь в `NovaServiceProvider`.

## Рекомендации для проекта

- Зафиксировать единое правило доступа к Nova через `isAdmin()`.
- Для критичных изменений в Nova добавлять Feature-тесты на доступ и базовые CRUD-сценарии.
- Держать бизнес-логику в сервисах, а в Nova - только представление и административные действия.



## Подключение внешних JS-файлов к Nova

### Структура файлов

Все кастомные JS-файлы для Nova должны находиться в:
```
public/js/nova/
```

Пример структуры:
```
public/
├── js/
│   └── nova/
│       ├── nova-multiselect-search.js
│       ├── custom-filters.js
│       └── modal-handler.js
```

### Подключение в NovaServiceProvider

В файле `app/Providers/NovaServiceProvider.php` в методе `boot()` используйте `Nova::serving()`:

```php
use Laravel\Nova\Events\ServingNova;

public function boot()
{
    parent::boot();
    
    // ... остальной код ...
    
    // Подключение JS-файлов
    Nova::serving(function (ServingNova $event) {
        // Подключаем скрипт поиска в мультиселект
        Nova::script('multiselect-search', asset('js/nova/nova-multiselect-search.js'));
        
        // Можно подключить несколько файлов
        Nova::script('custom-filters', asset('js/nova/custom-filters.js'));
        Nova::script('modal-handler', asset('js/nova/modal-handler.js'));
    });
}
```

### Подключение CSS-файлов

Аналогично для CSS используйте `Nova::style()`:

```php
Nova::serving(function (ServingNova $event) {
    Nova::style('custom-nova', asset('css/nova-custom.css'));
});
```

### Важные моменты

1. **Путь к файлу**: используйте `asset()` helper для генерации правильного пути
2. **Уникальный ключ**: первый параметр должен быть уникальным (например, `'multiselect-search'`)
3. **Порядок загрузки**: файлы загружаются в порядке подключения
4. **DOMContentLoaded**: в JS-файлах используйте `document.addEventListener('DOMContentLoaded', ...)` для инициализации после загрузки DOM
5. **MutationObserver**: для работы с динамически добавляемыми элементами (Nova использует Vue) используйте `MutationObserver`

### Пример: nova-multiselect-search.js

```javascript
document.addEventListener('DOMContentLoaded', function () {
    // Инициализация поиска в мультиселект
    function addSearch(container) {
        // ... логика поиска ...
    }
    
    // MutationObserver для отслеживания динамических изменений
    const observer = new MutationObserver(function () {
        // Переинициализация при добавлении новых элементов
    });
    
    observer.observe(document.body, { childList: true, subtree: true });
});
```

### Кэширование и очистка

После добавления нового JS-файла очистите кэш:

```bash
# Очистить кэш Laravel
php artisan cache:clear
php artisan config:clear
php artisan view:clear

# Очистить кэш браузера
# Ctrl + Shift + Delete (Windows) или Cmd + Shift + Delete (Mac)
# Выберите "Все время" и удалите кэш
```

Или используйте Hard Refresh:
- `Ctrl + F5` (Windows)
- `Cmd + Shift + R` (Mac)
