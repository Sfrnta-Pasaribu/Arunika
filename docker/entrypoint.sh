#!/bin/sh
set -e
cd /var/www/html
PORT="${PORT:-10000}"
sed -ri "s/Listen 80/Listen ${PORT}/" /etc/apache2/ports.conf
sed -ri "s/<VirtualHost \*:80>/<VirtualHost *:${PORT}>/" /etc/apache2/sites-available/000-default.conf

mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache public/avatars
touch database/database.sqlite
chown -R www-data:www-data storage bootstrap/cache database public/avatars

php artisan package:discover --ansi || true
php artisan config:clear
php artisan migrate --force
php artisan db:seed --class=ArunikaSeeder --force || true
php artisan arunika:import-csv --demo-reports || true
php artisan config:cache || true
php artisan route:cache || true

exec apache2-foreground
