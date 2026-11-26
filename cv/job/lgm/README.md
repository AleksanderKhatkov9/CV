# BZRMediaSpace

`BZRMediaSpace` - Laravel-приложение для подбора медиаразмещений, оформления заказов и администрирования контента через Nova.

## Что внутри

- Backend: PHP 8.1, Laravel 8, Horizon, Nova.
- Frontend: Vue 2, Bootstrap 4, Laravel Mix.
- Экспорт: PDF/Excel.
- База данных: MySQL.

## Структура документации

- `docs/about.md` - обзор проекта и стек.
- `docs/info.md` - архитектурный анализ.
- `docs/db.md` - ERD и описание БД.

## Быстрый локальный запуск (без Vagrant)

```bash
composer install
cp .env.example .env
php artisan key:generate
npm install
```

Далее заполните `.env`, затем:

```bash
php artisan migrate --seed
php artisan serve --host=0.0.0.0 --port=8000
npm run dev
```

## Запуск проекта в Vagrant

Ниже минимальный рабочий сценарий для Ubuntu-box (VirtualBox).

### 1) Требования на хосте

- Vagrant
- VirtualBox

### 2) Создайте `Vagrantfile` в корне проекта

```ruby
Vagrant.configure("2") do |config|
  config.vm.box = "ubuntu/jammy64"
  config.vm.hostname = "bzr-mediaspace"
  config.vm.network "private_network", ip: "192.168.56.20"

  # Папка проекта на хосте -> /var/www/bzr в VM
  config.vm.synced_folder ".", "/var/www/bzr", type: "virtualbox"

  config.vm.provider "virtualbox" do |vb|
    vb.memory = 4096
    vb.cpus = 2
  end

  config.vm.provision "shell", inline: <<-SHELL
    export DEBIAN_FRONTEND=noninteractive
    apt-get update
    apt-get install -y software-properties-common curl git unzip nginx mysql-server
    add-apt-repository ppa:ondrej/php -y
    apt-get update
    apt-get install -y php8.1 php8.1-fpm php8.1-cli php8.1-mysql php8.1-xml php8.1-mbstring php8.1-curl php8.1-zip php8.1-bcmath

    # Composer
    if ! command -v composer >/dev/null 2>&1; then
      curl -sS https://getcomposer.org/installer | php
      mv composer.phar /usr/local/bin/composer
    fi

    # Node.js 18
    if ! command -v node >/dev/null 2>&1; then
      curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
      apt-get install -y nodejs
    fi

    cd /var/www/bzr
    composer install
    if [ ! -f .env ]; then cp .env.example .env; fi
    php artisan key:generate
    npm install

    chown -R www-data:www-data /var/www/bzr/storage /var/www/bzr/bootstrap/cache
    chmod -R 775 /var/www/bzr/storage /var/www/bzr/bootstrap/cache
  SHELL
end
```

### 3) Поднимите VM

```bash
vagrant up
vagrant ssh
```

### 4) Настройте `.env` в VM

Внутри VM откройте `/var/www/bzr/.env` и укажите параметры БД, например:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=bzr_mediaspace
DB_USERNAME=root
DB_PASSWORD=
```

Создайте БД и примените миграции:

```bash
sudo mysql -e "CREATE DATABASE IF NOT EXISTS bzr_mediaspace CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
cd /var/www/bzr
php artisan migrate --seed
```

### 5) Запуск приложения

Для dev-режима:

```bash
cd /var/www/bzr
php artisan serve --host=0.0.0.0 --port=8000
npm run dev
```

После этого приложение доступно по `http://192.168.56.20:8000`.

## Полезные команды Vagrant

```bash
vagrant status
vagrant reload
vagrant halt
vagrant destroy -f
```

## Примечания

- Если используете дамп БД (`dump/bzr_mediaspace.sql`), импортируйте его вместо `migrate --seed`.
- Для production-сценария нужен отдельный Nginx + PHP-FPM конфиг, supervisor и очередь Horizon.
