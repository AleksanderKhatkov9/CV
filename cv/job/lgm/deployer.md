# Deployer в BZRMediaSpace

Этот файл описывает, как выполнять деплой проекта через `deployer` на основе текущих файлов `deploy.php` и `deploy_hosts.yml`.

## Что используется в проекте

- Основной сценарий деплоя: `deploy.php`.
- Хосты и окружения: `deploy_hosts.yml`.
- Окружения:
  - `test` (branch: `develop`, host: `192.168.5.11`)
  - `production` (branch: `master`, host: `10.66.71.3`)
- Во время деплоя загружаются:
  - `.env.test` или `.env.prod` в `{{deploy_path}}/shared/.env`
  - конфиги supervisor из `supervisor/test` или `supervisor/prod`

## Предварительные требования

На машине, откуда запускается деплой:

- PHP 8.1+
- Composer
- SSH-доступ к серверам (ключи, доступ пользователем из `deploy_hosts.yml`)
- `deployer` (локально или глобально)

Установка (если нужно):

```bash
composer require --dev deployer/deployer
```

## Базовые команды

Если Deployer установлен как dev-зависимость:

```bash
php vendor/bin/dep deploy test
php vendor/bin/dep deploy production
```

Если Deployer установлен глобально:

```bash
dep deploy test
dep deploy production
```

## Полезные проверки перед деплоем

```bash
php vendor/bin/dep list
php vendor/bin/dep config:dump test
php vendor/bin/dep config:dump production
php vendor/bin/dep ssh test
```

## Что делает пайплайн `deploy`

Сценарий из `deploy.php` выполняет шаги:

1. `deploy:prepare`, `deploy:release`, `deploy:update_code`
2. `uploads`:
   - для `production` загружает `.env.prod` и `supervisor/prod`
   - для `test` загружает `.env.test` и `supervisor/test`
3. `deploy:shared` (подключение shared-файлов/директорий)
4. `deploy:vendors` (`composer install`, в `production` с `composer_options`)
5. `npm:install` (пытается переиспользовать `node_modules` с прошлого релиза)
6. `npm:build`:
   - по умолчанию `npm run prod`
   - если указан `--build=dev`, то `npm run dev`
7. `deploy:writable`, `artisan:storage:link`
8. `artisan:view:cache`, `artisan:config:cache`, `artisan:migrate`
9. `deploy:symlink`, `cleanup`
10. После успешного деплоя:
   - `systemctl restart php8.1-fpm`
   - `supervisorctl reload`

## Примеры запуска

Деплой на test:

```bash
php vendor/bin/dep deploy test
```

Деплой на production:

```bash
php vendor/bin/dep deploy production
```

С dev-сборкой фронтенда (для test):

```bash
php vendor/bin/dep deploy test --build=dev
```

## Откат релиза

```bash
php vendor/bin/dep rollback test
php vendor/bin/dep rollback production
```

После rollback проверьте:

- открывается сайт;
- работают очереди;
- корректно перезапущены `php-fpm` и supervisor.

## Частые проблемы и решения

- `Permission denied (publickey)`  
  Проверьте SSH-ключи и пользователя в `deploy_hosts.yml`.

- Не найден `npm` на сервере  
  В `deploy.php` используется `which npm`; установите Node.js/npm на удаленном сервере.

- Ошибка `sudo` при перезапуске служб  
  Пользователь деплоя должен иметь права на:
  - `sudo systemctl restart php8.1-fpm`
  - `sudo supervisorctl reload`

- Не загрузился `.env`  
  Убедитесь, что есть файлы `.env.test` и `.env.prod` в корне проекта перед запуском деплоя.

- Падает `npm run prod`  
  Проверьте `node`/`npm` версии и доступные ресурсы сервера (RAM/CPU).

## Рекомендуемый рабочий процесс

1. Обновить ветку (`develop` для test, `master` для production).
2. Проверить локально сборку и тесты.
3. Выполнить деплой на `test`.
4. Проверить приложение на `test`.
5. Выполнить деплой на `production`.
6. Мониторить логи Laravel, Horizon и Nginx/Apache.

## Важно

- Не коммитьте секреты из `.env.*` в публичный репозиторий.
- Перед деплоем на production убедитесь, что миграции обратимы или есть план rollback.
