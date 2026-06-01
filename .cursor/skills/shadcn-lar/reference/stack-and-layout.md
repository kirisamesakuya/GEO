# shadcn-lar：栈、构建与布局

## components.json（基准）

```json
{
  "style": "new-york",
  "tsx": true,
  "tailwind": {
    "config": "tailwind.config.js",
    "css": "resources/css/app.css",
    "baseColor": "neutral",
    "cssVariables": true
  },
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils",
    "ui": "@/components/ui",
    "hooks": "@/hooks",
    "app": "@/pages"
  }
}
```

GEO 若调整 `baseColor` 或 CSS 变量，须同步 `docs/UI设计规范.md`。

## Vite 要点

- 入口：`resources/js/app.tsx`
- `laravel-vite-plugin` 的 `refresh` 包含 `Modules/*/resources/js/**`
- `resolve.alias`：`@` 与 `@modules/{Name}`
- `manualChunks`：React/Inertia 进 `vendor`；各 Module 进 `module-{name}`

## app.tsx 页面解析

1. `import.meta.glob('./pages/**/*.tsx')` — 主应用
2. `import.meta.glob('../../Modules/*/resources/js/pages/**/*.tsx')` — 模块
3. 名称含 `::` 时拆分为模块名 + 页面路径

错误信息应包含期望的物理路径，便于调试。

## 布局层级

```
Providers (theme, tooltip)
  └── AppLayout / AuthenticatedLayout
        ├── Sidebar（导航、折叠组）
        ├── Header（面包屑、用户菜单）
        └── PageLayout（标题区 + 内容区）
```

- 未登录：`GuestLayout`
- 设置类子页：`settings-layout` 等专用布局

新页面默认挂在 `AuthenticatedLayout` 下，不要重复实现整套 Shell。

## i18n

- 初始化：`initI18n(locale, translations)`，数据来自 Inertia `initialPage.props`
- 文案键与 Laravel `lang/` 保持一致

## TypeScript

- `strict: true`，禁止 `any`
- 共享类型：`resources/js/types/`；模块类型：`Modules/*/resources/js/types/`
- Ziggy：`ziggy-js` 别名指向 `vendor/tightenco/ziggy`

## 文件命名

- React 文件：PascalCase 组件文件（如 `TransactionTable.tsx`）或 kebab 目录 + `index.tsx`（与上游页面一致即可）
- 单文件建议 < 200 行；超出则拆 `components/` 子组件
