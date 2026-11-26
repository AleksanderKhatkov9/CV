# Сборка Nova-компонентов BZR

Проект содержит два независимых Laravel Nova card-компонента:

- `Client/` — карточка клиента (`bzr/client`)
- `Order/` — карточка заказа (`bzr/order`)

Каждый компонент собирается отдельно. Структура и процесс сборки идентичны.

---

## Стек

| Инструмент       | Версия       |
|------------------|--------------|
| Laravel Mix      | ^6.0.25      |
| Webpack          | (через Mix)  |
| Vue              | 2.x          |
| Sass             | ^1.36        |
| Tailwind CSS     | ^3.1         |
| Node.js          | ≥ 16         |
| npm              | ≥ 8          |

---

## Структура компонента

```
Client/                        Order/
├── dist/                      ├── dist/
│   ├── js/card.js             │   ├── js/card.js
│   └── css/card.css           │   └── css/card.css
├── resources/
│   ├── js/card.js             # точка входа JS/Vue
│   └── sass/card.scss         # точка входа стилей
├── src/
│   ├── CardServiceProvider.php
│   └── Client.php             # (или Order.php)
├── routes/
├── package.json
├── composer.json
├── webpack.mix.js
├── tailwind.config.js
└── patch-webpackbar.js        # патч совместимости (см. ниже)
```

---

## Установка зависимостей

Выполнить в каждом компоненте:

```bash
cd nova-components/Client
npm install

cd ../Order
npm install
```

---

## Сборка

### Режимы

| Команда           | Описание                                      |
|-------------------|-----------------------------------------------|
| `npm run dev`     | Разработка: патч + однократная сборка         |
| `npm run watch`   | Разработка: патч + сборка с отслеживанием (polling каждые 500 ms — для Vagrant / shared folders) |
| `npm run watch-poll` | То же, с флагом `--watch-poll` webpack (дублирует polling из `webpack.mix.js`) |
| `npm run prod`    | Продакшн: патч + минификация                  |

> Все команды кроме `development` и `hot` автоматически запускают `patch-webpackbar.js` перед сборкой.

### Пример

```bash
# Разработка
npm run dev

# Продакшн
npm run prod
```

Результат сборки попадает в `dist/js/card.js` и `dist/css/card.css`.

### Vagrant / Homestead

Webpack polling включён в `webpack.mix.js` (`watchOptions.poll: 500`), потому что shared folder VirtualBox не передаёт file events в Linux.

```bash
cd ~/bzr-mediaspace/nova-components/Client
npm run watch
```

Проверка, что watcher видит изменения (из VM, пока `watch` запущен):

```bash
touch resources/js/components/Client.vue
# в терминале watch должно появиться «webpack compiled»
```

Если `touch` срабатывает, а сохранение из IDE на Windows — нет, правки идут в другую копию проекта: проверьте `Homestead.yaml` (mapped folder) и путь, из которого открыт проект в редакторе.

---

## Патч webpackbar@5

### Проблема

`webpackbar@5` (используется внутри `laravel-mix@6`) перезаписывает `this.options` родительского класса `webpack.ProgressPlugin`, передавая туда поля `name`, `color`, `reporters`, `reporter`, `profile`. Webpack 5 не принимает эти поля в `ProgressPlugin.options`, что приводит к ошибке сборки:

```
TypeError: this.options.handler is not a function
```

### Решение

Скрипт `patch-webpackbar.js` переименовывает `this.options` → `this.barOptions` внутри файла `webpackbar/dist/index.cjs`, изолируя состояние плагина от родительского класса.

### Исходный код патча

```js
/**
 * Патч webpackbar@5 для совместимости с webpack@5.
 * Проблема: webpackbar перезаписывает this.options родительского класса
 * webpack.ProgressPlugin, передавая туда name/color/reporters/reporter,
 * которые webpack 5 не принимает.
 * Решение: переименовать this.options -> this.barOptions внутри WebpackBarPlugin.
 */

const fs = require('fs');
const path = require('path');

// npm может положить webpackbar в разные места в зависимости от ОС и версии npm
const candidates = [
    path.join(__dirname, 'node_modules', 'laravel-mix', 'node_modules', 'webpackbar', 'dist', 'index.cjs'),
    path.join(__dirname, 'node_modules', 'webpackbar', 'dist', 'index.cjs'),
];

const file = candidates.find(f => fs.existsSync(f));

if (!file) {
    console.log('[patch-webpackbar] файл webpackbar не найден, пропускаем');
    candidates.forEach(c => console.log('  -', c));
    process.exit(0);
}

console.log('[patch-webpackbar] найден файл:', file);

let content = fs.readFileSync(file, 'utf8');

if (content.includes('this.barOptions')) {
    console.log('[patch-webpackbar] патч уже применён');
    process.exit(0);
}

content = content
    .replace(
        'this.options = Object.assign({}, DEFAULTS, options)',
        'this.barOptions = Object.assign({}, DEFAULTS, options)'
    )
    .replace(/this\.options\.name/g,      'this.barOptions.name')
    .replace(/this\.options\.color/g,     'this.barOptions.color')
    .replace(/this\.options\.reporters/g, 'this.barOptions.reporters')
    .replace(/this\.options\.reporter/g,  'this.barOptions.reporter')
    .replace(/this\.options\.profile/g,   'this.barOptions.profile');

fs.writeFileSync(file, content, 'utf8');
console.log('[patch-webpackbar] патч успешно применён');
```

### Как работает патч

```
patch-webpackbar.js
│
├── Ищет файл index.cjs в двух местах:
│   ├── node_modules/laravel-mix/node_modules/webpackbar/dist/index.cjs
│   └── node_modules/webpackbar/dist/index.cjs
│
├── Если файл не найден — выходит без ошибки (exit 0)
├── Если патч уже применён (содержит 'this.barOptions') — пропускает
└── Применяет замены:
    this.options = Object.assign(...)  →  this.barOptions = Object.assign(...)
    this.options.name                  →  this.barOptions.name
    this.options.color                 →  this.barOptions.color
    this.options.reporters             →  this.barOptions.reporters
    this.options.reporter              →  this.barOptions.reporter
    this.options.profile               →  this.barOptions.profile
```

Патч идемпотентен: повторный запуск безопасен.

### Ручной запуск патча

```bash
node patch-webpackbar.js
```

Ожидаемый вывод при первом применении:
```
[patch-webpackbar] найден файл: .../webpackbar/dist/index.cjs
[patch-webpackbar] патч успешно применён
```

Ожидаемый вывод при повторном запуске:
```
[patch-webpackbar] патч уже применён
```

---

## webpack.mix.js

### Client

```js
mix
    .setPublicPath('dist')
    .js('resources/js/card.js', 'js')
    .vue({ version: 2 })
    .sass('resources/sass/card.scss', 'css', {
        sassOptions: { quietDeps: true }  // подавляет предупреждения legacy Sass API
    })
    .options({
        postCss: [tailwindcss('./tailwind.config.js')],
    })
    .webpackConfig({
        watchOptions: {
            poll: 500,
            aggregateTimeout: 300,
            ignored: /node_modules/,
        },
    });
```

### Order

```js
mix
    .setPublicPath('dist')
    .js('resources/js/card.js', 'js')
    .sass('resources/sass/card.scss', 'css')
    .options({
        postCss: [tailwindcss('./tailwind.config.js')],
    })
    .webpackConfig({
        watchOptions: {
            poll: 500,
            aggregateTimeout: 300,
            ignored: /node_modules/,
        },
    })
    .vue()
```

> Отличие: в `Client` явно указана `{ version: 2 }` для Vue и опция `quietDeps` для Sass.

---

## Tailwind CSS

Конфигурация `tailwind.config.js` одинакова для обоих компонентов:

```js
module.exports = {
  purge: [
    './resources/**/*.js',
    './resources/**/*.vue',
  ],
  darkMode: false,
  theme: { extend: {} },
  variants: {},
  plugins: [],
}
```

Purge сканирует все `.js` и `.vue` файлы в `resources/` и удаляет неиспользуемые CSS-классы в продакшн-сборке.

---

## Регистрация в Laravel Nova

Компоненты подключаются через `composer.json` основного проекта:

```json
"repositories": [
    { "type": "path", "url": "./nova-components/Client" },
    { "type": "path", "url": "./nova-components/Order" }
],
"require": {
    "bzr/client": "*",
    "bzr/order": "*"
}
```

После `composer update` сервис-провайдеры регистрируются автоматически через `extra.laravel.providers`.

---

## Типичные ошибки

### `TypeError: this.options.handler is not a function`
Патч не применён. Запустите `node patch-webpackbar.js` или используйте `npm run dev` / `npm run prod`.

### `Cannot find module 'vue-template-compiler'`
Версия `vue-template-compiler` должна совпадать с версией `vue`. Проверьте:
```bash
npm ls vue vue-template-compiler
```

### Sass deprecation warnings
В `Client` добавлена опция `quietDeps: true`. Для `Order` можно добавить аналогично:
```js
.sass('resources/sass/card.scss', 'css', {
    sassOptions: { quietDeps: true }
})
```
