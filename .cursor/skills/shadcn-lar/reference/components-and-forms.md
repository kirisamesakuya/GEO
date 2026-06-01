# shadcn-lar：组件与表单

## 组件分层

| 位置 | 用途 |
|------|------|
| `components/ui/*` | shadcn 生成的基础组件，少改逻辑 |
| `components/*` | 应用级复用（DataTable 封装、PageHeader、StatCard） |
| `pages/**/components` | 仅该页面使用的子组件 |
| `Modules/*/resources/js/components` | 模块内复用 |

新增 shadcn 组件：

```bash
pnpm dlx shadcn@latest add button card dialog form table dropdown-menu
```

## 常用组合

### 页面骨架

```tsx
import { Head } from '@inertiajs/react'
import { AppLayout } from '@/layouts'
import { PageHeader } from '@/components/page-header'

export default function ExamplePage({ title }: { title: string }) {
  return (
    <AppLayout>
      <Head title={title} />
      <PageHeader title={title} />
      <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
        {/* 内容 */}
      </div>
    </AppLayout>
  )
}
```

### 表单（Inertia + shadcn）

```tsx
import { useForm } from '@inertiajs/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function ExampleForm() {
  const { data, setData, post, processing, errors } = useForm({
    name: '',
  })

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        post(route('example.store'))
      }}
      className="space-y-4"
    >
      <div className="space-y-2">
        <Label htmlFor="name">名称</Label>
        <Input
          id="name"
          value={data.name}
          onChange={(e) => setData('name', e.target.value)}
        />
        {errors.name && (
          <p className="text-sm text-destructive">{errors.name}</p>
        )}
      </div>
      <Button type="submit" disabled={processing}>
        保存
      </Button>
    </form>
  )
}
```

复杂校验可改用 `react-hook-form` + `zod` + shadcn `Form`（与 upstream 示例一致）。

### 数据表格

- 列定义与行操作分离
- 空状态、加载态使用 `Skeleton` 或 Inertia 局部 `router.reload({ only: [...] })`
- 批量操作放在表格上方工具栏

### 反馈

- 成功/失败：shadcn `Sonner` / `toast`（与 `providers.tsx` 配置一致）
- 危险操作：`AlertDialog` 二次确认

## Tailwind 与 GEO 色板

优先使用语义类：`bg-background`、`text-foreground`、`text-muted-foreground`、`border-border`。

GEO 品牌色（见 `docs/UI设计规范.md`）通过 CSS 变量扩展，例如：

```css
/* resources/css/app.css — 示例，按设计规范调整 */
:root {
  --primary: 221 83% 53%; /* #1D4ED8 近似 */
}
```

避免硬编码大量 `#hex`；必须用时集中在 `app.css` 变量层。

## 无障碍

- 图标按钮：`aria-label`
- 对话框：使用 shadcn `Dialog` / `Sheet`，不手写 `display:none` 切换
- 表格：`<th scope="col">`；可排序列标明状态

## 反模式

- 在页面内复制整套 Sidebar/Header
- 用 `fetch` 直接打 API 替代 Inertia（除非明确为局部 JSON 接口）
- 引入第二套 UI 库（MUI、Ant Design）
- 忽略 `errors` / `processing` 导致重复提交
