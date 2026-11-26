# О проекте BZRMediaSpace

## Назначение

`BZRMediaSpace` — веб-приложение для подбора и оформления медиаразмещений с административным управлением и экспортом материалов (презентации/отчеты).

## Технологический стек

### Backend

- PHP 8.1
- Laravel 8
- Laravel Horizon (очереди)
- Laravel Nova (админ-панель)

### Frontend

- Vue.js 2
- Bootstrap 4
- Axios
- jQuery
- SASS

### Сборка и зависимости

- Node.js + npm
- Laravel Mix 4 (Webpack)
- Composer

## Основные технологии и библиотеки

- `barryvdh/laravel-dompdf` — генерация PDF
- `rap2hpoutre/fast-excel` — экспорт данных в Excel
- `maatwebsite/excel` — работа с Excel
- `guzzlehttp/guzzle` — HTTP-клиент
- `laravel/horizon` — управление queue workers

## Архитектура (высокий уровень)

- Монолитное Laravel-приложение
- Серверный рендер Blade-шаблонов
- Отдельные сервисные классы в `app/Services`
- Кастомные Nova-компоненты в `nova-components`

## Базовые команды для разработки

```bash
composer install
npm install
php artisan serve
npm run dev
```

## Статус и рекомендации

- Проект работает на стабильном, но устаревающем frontend-стеке (Vue 2 + Mix 4).
- Рекомендуется поэтапная модернизация зависимостей и усиление тестового покрытия.
