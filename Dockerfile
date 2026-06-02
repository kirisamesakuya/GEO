# 第一阶段：构建前端资源
FROM node:22-alpine AS frontend

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY vite.config.ts tsconfig.json tsconfig.app.json tsconfig.node.json tailwind.config.js postcss.config.js components.json ./
COPY resources/ resources/
COPY public/ public/
COPY index.html ./
RUN npm run build:laravel

# 第二阶段：安装 PHP 依赖
FROM composer:2 AS vendor

WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-interaction --no-progress --no-scripts --optimize-autoloader

# 第三阶段：最终运行镜像 (Debian 版，预编译扩展，构建快)
FROM php:8.4-fpm

# 切换到阿里云 Debian 镜像源，解决国内下载慢的问题
RUN sed -i 's/deb.debian.org/mirrors.aliyun.com/g' /etc/apt/sources.list.d/debian.sources

# 安装系统依赖和 Nginx
# 注意：pdo、pdo_sqlite、mbstring 在 php:8.2-fpm 镜像中已内置，无需编译
RUN apt-get update && apt-get install -y --no-install-recommends \
    nginx \
    sqlite3 \
    libpng-dev \
    libjpeg-dev \
    libfreetype6-dev \
    libonig-dev \
    libxml2-dev \
    curl \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install -j$(nproc) \
        pdo_mysql \
        exif \
        bcmath \
        gd \
        opcache \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# 复制 Nginx 配置（使用 Debian 标准路径）
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
# 删除 Debian 自带的默认站点配置，避免冲突
RUN rm -f /etc/nginx/sites-enabled/default

# 复制应用代码
WORKDIR /var/www/html
COPY --chown=www-data:www-data . .
COPY --from=vendor /app/vendor/ vendor/
COPY --from=frontend /app/public/build/ public/build/

# 设置权限
RUN mkdir -p /var/www/html/storage/framework/{cache,views,sessions,testing} \
    && mkdir -p /var/www/html/storage/logs \
    && mkdir -p /var/www/html/bootstrap/cache \
    && mkdir -p /run/nginx \
    && chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache \
    && chmod -R 775 /var/www/html/storage /var/www/html/bootstrap/cache

# 复制入口脚本
COPY docker/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh

EXPOSE 80

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
