#!/bin/sh
set -e

# 生成 APP_KEY（如果不存在）
if [ ! -f /var/www/html/.env ]; then
    cp /var/www/html/.env.example /var/www/html/.env
    php /var/www/html/artisan key:generate --force

    # 覆盖为生产环境配置
    sed -i 's/APP_ENV=.*/APP_ENV=production/' /var/www/html/.env
    sed -i 's/APP_DEBUG=.*/APP_DEBUG=false/' /var/www/html/.env

    # 设置 APP_URL：优先使用环境变量，否则默认使用相对路径避免白屏
    if [ -n "$APP_URL" ]; then
        sed -i "s|APP_URL=.*|APP_URL=${APP_URL}|" /var/www/html/.env
    else
        # 使用空 APP_URL 让资源走相对路径，解决外网访问白屏问题
        sed -i 's/APP_URL=.*/APP_URL=/' /var/www/html/.env
    fi
fi

# 创建 SQLite 数据库文件
touch /var/www/html/database/database.sqlite
chown www-data:www-data /var/www/html/database/database.sqlite

# 运行数据库迁移
php /var/www/html/artisan migrate --force

# 缓存优化
php /var/www/html/artisan config:cache
php /var/www/html/artisan route:cache
php /var/www/html/artisan view:cache

# 启动 PHP-FPM
php-fpm -D

# 启动 Nginx（前台运行）
exec nginx -g "daemon off;"
