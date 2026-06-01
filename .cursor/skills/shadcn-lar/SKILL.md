---
name: shadcn-lar
description: >-
  GEO 前端开发规范，基于 binjuhor/shadcn-lar（Laravel + Inertia.js + shadcn/ui +
  Tailwind + TypeScript）。在实现 React 页面、管理后台、shadcn 组件、Inertia 路由、模块化
  前端或对齐 shadcn-lar 脚手架时使用。
---

# shadcn-lar 前端规范（GEO）

本技能将 [shadcn-lar](https://github.com/binjuhor/shadcn-lar) 作为 GEO 管理端前端的**参考实现与约定来源**。实现前优先对照仓库内同类页面；新建功能时遵循下列栈与目录约定。

## 必读文档（优先级）

1. **GEO 品牌与视觉**：`docs/UI设计规范.md`（色彩、字号、间距；与 shadcn CSS 变量对齐时以 GEO 文档为准）
2. **本技能参考**：`.cursor/skills/shadcn-lar/reference/` 下的栈说明与组件约定
3. **上游模板**（网络可用时）：https://github.com/binjuhor/shadcn-lar

## 技术栈（固定）

| 层 | 选型 |
|----|------|
| 后端 | Laravel 12.x |
| 前后端桥接 | Inertia.js（`@inertiajs/react`） |
| UI | shadcn/ui（`new-york` 风格，`components.json`） |
| 样式 | Tailwind CSS + CSS 变量主题 |
| 构建 | Vite + `@vitejs/plugin-react` |
| 语言 | TypeScript（`strict: true`） |
| 图标 | Tabler Icons（README）；`components.json` 默认 lucide，新增组件与现有页面保持一致 |
| 模块化 | nwidart/laravel-modules（可选） |

**禁止**在未明确要求时引入 MUI、TanStack Router、独立 SPA 路由等与 shadcn-lar 不一致的栈。

## 目录结构

```
resources/js/
  app.tsx              # Inertia 入口、页面 glob、Module:: 解析
  providers.tsx        # Theme、Tooltip 等全局 Provider
  bootstrap.ts
  components/          # 跨模块可复用（含 components/ui/）
  hooks/
  layouts/             # AuthenticatedLayout、GuestLayout、app-layout/*
  lib/                 # utils、i18n 等
  pages/               # 主应用 Inertia 页面
  types/
  config/

Modules/{ModuleName}/resources/js/
  pages/               # Inertia::render('Module::path') 对应此处
  components/
  types/
```

路径别名：`@/` → `resources/js/`；模块：`@modules/{Module}/*` → `Modules/{Module}/resources/js/*`（见 `tsconfig.json` / `vite.config.js`）。

## Inertia 页面约定

### 控制器渲染

```php
// 主应用
return Inertia::render('dashboard/index', [...]);

// 模块
return Inertia::render('Finance::transactions/index', [...]);
```

### 前端解析（与 app.tsx 一致）

- `dashboard/index` → `resources/js/pages/dashboard/index.tsx`
- `Finance::transactions/index` → `Modules/Finance/resources/js/pages/transactions/index.tsx`

页面组件使用 **默认导出**；在 `AuthenticatedLayout` / `AppLayout` 内嵌套内容。

### 页面 Props

- 使用 `PageProps` / 模块内 `types` 扩展，避免 `any`
- 表单提交：`useForm` from `@inertiajs/react` 或 shadcn Form + 服务端校验错误映射

## shadcn/ui 约定

- 组件安装：`pnpm dlx shadcn@latest add <name>`（与根目录 `components.json` 一致）
- 别名：`@/components/ui/*`、`@/lib/utils`（`cn()`）
- 布局：复用 `layouts/app-layout`（Sidebar、Header、Command 搜索）
- 表单：`react-hook-form` + `zod` + shadcn `Form` 字段组件
- 表格：优先 shadcn `Table` / Data Table 模式；大数据列表参考 Finance 模块列表页
- 主题：支持 light/dark；语义色映射到 `docs/UI设计规范.md` 中的 primary / success / warning / danger

## 组件编写清单

- [ ] 函数组件 + 明确 Props 接口（`import type`）
- [ ] 业务组件放 `pages` 同级 `components/` 或模块 `components/`
- [ ] 仅 UI 原语放 `components/ui/`
- [ ] 类名用 Tailwind + `cn()`；不写内联 style 除非动态计算
- [ ] 链接与跳转：`Link` from `@inertiajs/react` 或 `router.visit`
- [ ] 无障碍：Radix 组件自带焦点管理；自定义按钮/图标补 `aria-label`
- [ ] 中文文案与 GEO PRD 术语一致（发布方 / 服务商 / 平台等）

## 模块化前端

新建模块时：

```bash
php artisan module:scaffold ModuleName --with-crud --entity=EntityName
```

并在 `vite.config.js` / `tsconfig.json` 增加 `@modules/ModuleName` 别名与 `manualChunks` 中的 `module-*` 分包（参考上游 `vite.config.js`）。

## 开发命令

```powershell
pnpm install
composer install
php artisan migrate
pnpm run dev
php artisan serve
```

## 与 GEO 的差异处理

| 场景 | 做法 |
|------|------|
| 色彩/字体 | 以 `docs/UI设计规范.md` 为准，映射到 Tailwind / CSS 变量 |
| 业务域 | 按 PRD 命名路由与页面，结构仍遵循 shadcn-lar |
| 尚未初始化 Laravel 代码库 | 可从 shadcn-lar 模板 `site:generate` 或 clone 后迁入 GEO 模块 |

## 延伸阅读

- [stack-and-layout.md](reference/stack-and-layout.md) — Vite、布局、i18n、模块解析
- [components-and-forms.md](reference/components-and-forms.md) — shadcn 组件与表单模式

## 上游技能包（可选）

shadcn-lar 在 `.claude/skills/` 还 bundled 通用技能（`ui-styling`、`frontend-development` 等）。GEO 已用本技能覆盖 **Laravel + Inertia + shadcn** 场景；需要完整上游包时可在网络畅通后执行：

```powershell
git clone --depth 1 https://github.com/binjuhor/shadcn-lar.git .vendor/shadcn-lar
Copy-Item -Recurse .vendor/shadcn-lar/.claude/skills/ui-styling .cursor/skills/ -ErrorAction SilentlyContinue
```

（复制后按需删减，避免与 `shadcn-lar` 技能重复。）
