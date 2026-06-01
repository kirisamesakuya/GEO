<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

/** 将 /api 代理到 mock-db，供 Laravel :8000 同源访问（避免浏览器 CORS） */
Route::any('/api/{path?}', function (Request $request, ?string $path = '') {
    $base = rtrim(config('services.mock_api.url', 'http://127.0.0.1:3100'), '/');
    $target = $base.'/api/'.ltrim($path ?? '', '/');
    if ($request->getQueryString()) {
        $target .= '?'.$request->getQueryString();
    }

    $headers = [];
    foreach (['Content-Type', 'X-User-Id', 'Accept'] as $name) {
        if ($request->hasHeader($name)) {
            $headers[$name] = $request->header($name);
        }
    }

    $method = strtoupper($request->method());
    // Docker 内 Guzzle 解析 host.docker.internal 可能走 IPv6 导致连不上宿主机 mock API
    $pending = Http::withHeaders($headers)
        ->timeout(120)
        ->withOptions(['curl' => [CURLOPT_IPRESOLVE => CURL_IPRESOLVE_V4]]);

    try {
        $response = in_array($method, ['GET', 'HEAD'], true)
            ? $pending->send($method, $target)
            : $pending->withBody($request->getContent(), $request->header('Content-Type', 'application/json'))
                ->send($method, $target);
    } catch (\Illuminate\Http\Client\ConnectionException $e) {
        return response()->json([
            'error' => '无法连接 Mock API，请确认 mock-db 已启动（npm run mock:api）',
            'target' => $target,
            'hint' => 'Docker 下 Laravel 需使用 MOCK_API_URL=http://host.docker.internal:3100',
        ], 503);
    }

    $out = response($response->body(), $response->status());
    $contentType = $response->header('Content-Type');
    if ($contentType) {
        $out->header('Content-Type', is_array($contentType) ? $contentType[0] : $contentType);
    }

    return $out;
})->where('path', '.*');

Route::get('/{path?}', function () {
    return Inertia::render('GeoApp');
})->where('path', '.*');
