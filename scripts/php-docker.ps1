$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$mount = ($projectRoot -replace '\\', '/')

if ($args.Count -ge 1 -and $args[0] -eq 'serve') {
    # 容器内 127.0.0.1 不是宿主机；mock API 跑在宿主机 :3100 时用 host.docker.internal
    docker run --rm -p 8000:8000 -v "${mount}:/app" -w /app `
        -e MOCK_API_URL=http://host.docker.internal:3100 `
        php:8.4-cli php artisan serve --host=0.0.0.0 --port=8000
    exit $LASTEXITCODE
}

docker run --rm -v "${mount}:/app" -w /app php:8.4-cli php artisan @args
exit $LASTEXITCODE
