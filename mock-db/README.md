# GEO MOCK 数据库（Demo）

三端（发布端 / 接单端 / 平台端）共用 **一套 PostgreSQL**，通过 REST API 读写，保证用户、品牌、项目、任务、GEO 分析、算力流水、入驻申请等数据 **外键关联一致**。

## 架构

```
┌─────────────┐     /api proxy      ┌──────────────────┐
│  Vite 前端   │ ─────────────────► │  mock-api :3100  │
│  :5173      │                    │  (Express)       │
└─────────────┘                    └────────┬─────────┘
                                            │
                                            ▼
                                   ┌──────────────────┐
                                   │ PostgreSQL :5433 │
                                   │  geo_mock        │
                                   └──────────────────┘
```

## 快速启动

在项目根目录 `d:\GEO`：

```powershell
# 1. 启动 PostgreSQL（自动执行 schema + seed）
npm run mock:up

# 2. 安装并启动 API（本机开发，推荐）
cd mock-db
npm install
npm run dev
```

另开终端启动前端：

```powershell
cd d:\GEO
npm run dev
```

### 全部跑在 Docker 内（可选）

```powershell
docker compose -f mock-db/docker-compose.yml up -d --build
```

此时 API 同样在 http://127.0.0.1:3100，数据库端口 **5433**。

## 演示账号（种子数据）

| 角色 | 手机号 | 用户 ID | 说明 |
|------|--------|---------|------|
| 发布端 | 13800000001 | u1 | 南京口腔诊所，品牌 b1，项目 p1/p2 |
| 接单端（已入驻） | 13900000002 | u2 | 知乎医疗号，已审核，承接 t1/t2/t4 |
| 接单端（未入驻） | 13900000004 | u5 | 未提交入驻，可完整体验入驻流程 |
| 平台端 | 任意（走 u3） | u3 | 平台运营 |
| 待审核接单方 | 13900000003 | u4 | 已提交入驻申请 o2，待平台审核 |

关联示例：`t1`（待验收，可点验收通过）← 接单方 `u2` ← 项目 `p1` ← 品牌 `b1` ← 商家 `u1`；`t5` 为工作台「发布」演示用草稿（需 `mock:down` 后重建库才有种子）；GEO 分析 `ga-demo` 关联同一品牌。

## 演示闭环（状态机 API）

| 步骤 | 角色 | 操作 |
|------|------|------|
| 1 | 发布端 u1 | 品牌 → GEO 分析 → AI 计划 → 工作台草稿「发布」/ 验收 `t1` |
| 2 | 接单端 u2 | 任务大厅「立即接单」t3 → 我的订单「开始制作」→「提交交付物」 |
| 3 | 发布端 u1 | 任务验收页「验收通过」 |
| 4 | 平台端 u3 | 入驻审核 o2；争议裁定（可先发起平台介入） |

写操作 API：`POST /api/tasks`、`/publish`、`/withdraw`、`/accept`、`/quotes`、`/deliverables`、`/accept-delivery` 等；草稿 `PATCH/DELETE /api/tasks/:id`；项目归档 `PATCH /api/projects/:id`（`status: archived`）。详见 `src/index.ts`。

平台配置 §7.7：`GET/POST/PATCH /api/platform/config`、`GET /api/platform/config/logs`；接单方资源：`/api/provider/resources`；商家禁用：`PATCH /api/users/:id/disabled`。

## 重置数据库

删除卷并重建（会清空所有演示中写入的数据）：

```powershell
npm run mock:down
docker volume rm geo_mock_pgdata
npm run mock:up
```

仅恢复任务大厅可接单（不重装库）：

```powershell
Get-Content d:\GEO\mock-db\sql\07-demo-reset-marketplace.sql | docker exec -i geo-mock-postgres psql -U geo_mock -d geo_mock
```

## 环境变量

| 变量 | 默认 |
|------|------|
| `DATABASE_URL` | `postgresql://geo_mock:geo_mock_secret@127.0.0.1:5433/geo_mock` |
| `PORT` | `3100` |

前端通过 Vite 代理访问 `/api`，也可设置 `VITE_MOCK_API_URL=http://127.0.0.1:3100/api`。

## SQL 文件

- `sql/01-schema.sql` — 表结构与外键
- `sql/02-seed.sql` — 三端关联演示数据

修改 seed 后需重置卷或手动执行 `npm run db:reset`（在 `mock-db` 目录）。
