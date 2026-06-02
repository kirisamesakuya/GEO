# GEO 投放助手

C2C GEO 投放撮合平台（发布端 / 接单端 / 平台端），产品需求见 `docs/PRD-GEO投放助手-MVP/GEO投放助手_MVP_PRD_v1.1.md`。

## 技术栈

| 层 | 实现 |
|----|------|
| 前端 | Vite + React 19 + TypeScript + Tailwind + shadcn/ui |
| 路由 | **Laravel 12 + Inertia.js**（根页面 `GeoApp` 内仍用 React Router，便于渐进迁移） |
| 业务 API（MVP） | `mock-db`（PostgreSQL + Node :3100） |
| 应用后端 | Laravel 12 + SQLite（会话/队列等骨架，业务 API 待迁） |

前端规范：`.cursor/skills/shadcn-lar/SKILL.md`、`docs/UI设计规范.md`。

## 快速开始（MVP 演示，推荐）

需要：**Node.js**、**Docker**（PostgreSQL）。

```powershell
cd d:\GEO
npm install

# 1) Mock 数据库
npm run mock:up

# 2) Mock API（终端 A）
npm run mock:api          # http://127.0.0.1:3100

# 3) 前端（终端 B）
npm run dev               # http://127.0.0.1:5173
```

浏览器打开 **http://127.0.0.1:5173**。前端请求走同源 `/api`，由 Vite 代理到 `http://127.0.0.1:3100`（勿设置 `VITE_MOCK_API_URL`）。

演示账号：发布端 `13800000001`、接单端已入驻 `13900000002`、接单端未入驻（体验入驻）`13900000004`、平台端在登录页选择平台端。

## Laravel + Inertia（可选）

需要 Inertia 集成时再启 Laravel，并单独构建前端资源：

```powershell
npm run build:laravel
npm run serve             # http://127.0.0.1:8000
```

其它 Artisan 命令（Docker PHP 8.4）：`npm run artisan -- migrate`

## MVP 已覆盖页面（对齐 PRD v1.1）

**发布端**：登录/注册、品牌、算力、GEO 分析、项目/工作台/AI 计划、任务发布与验收。

**接单端**：入驻、任务大厅、订单、资源。

**平台端**：看板、商家、GEO 监控、算力、入驻/订单/争议。

共享：任务状态机、MOCK PostgreSQL、最小埋点。详见 [mock-db/README.md](mock-db/README.md)。

演示账号：发布端 `13800000001`、接单端已入驻 `13900000002`、接单端未入驻（体验入驻）`13900000004`、平台端在登录页选择平台端。

## 脚本

| 命令 | 说明 |
|------|------|
| `npm run dev` | Vite 开发（Laravel 联调时与 `npm run serve` 同开） |
| `npm run serve` | `php artisan serve`（Docker PHP 8.4） |
| `npm run artisan -- …` | 任意 Artisan 子命令 |
| `npm run build` | 构建到 `public/build` |
| `npm run mock:up` / `mock:api` | Mock 数据库与 API |

## 目录

```
app/                   # Laravel
resources/js/          # React（Pages/GeoApp + 三端 pages）
resources/views/       # app.blade.php（Inertia 根）
routes/web.php         # SPA 回退到 Inertia
mock-db/               # MVP Mock API + PostgreSQL
docs/                  # PRD、Laravel 安装指南
scripts/php-docker.ps1 # Docker 跑 Artisan
```

## 后续

1. 将 `resources/js/router.tsx` 各路由拆为独立 Inertia 页面 + `routes/web.php`。
2. 业务 API 从 `mock-db` 迁入 Laravel。
3. 参考 [shadcn-lar](https://github.com/binjuhor/shadcn-lar) 与 `docs/LARAVEL_INERTIA_手动安装指南.md`。

```powershell
powershell -ExecutionPolicy Bypass -File scripts/sync-shadcn-lar-skills.ps1
```

## 许可

项目文档与业务定义归 GEO 产品所有；shadcn-lar 模板遵循其上游 MIT 许可。
