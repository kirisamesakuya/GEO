import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/contexts/auth-context'
import { roleHome } from '@/layouts/portal-shell'
import type { UserRole } from '@/types'

const roles: { role: UserRole; title: string; desc: string }[] = [
  { role: 'publisher', title: '发布端', desc: '品牌 · GEO 分析 · 发任务 · 验收' },
  { role: 'provider', title: '接单端', desc: '入驻审核通过后接单、交付' },
  { role: 'platform_admin', title: '平台端', desc: '审核、监控、争议裁定' },
]

export default function HomePage() {
  const { user, isAuthenticated, login } = useAuth()

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 p-8">
      <div className="mb-8 text-center text-white">
        <h1 className="text-3xl font-bold tracking-wide">GEO 投放助手</h1>
        <p className="mt-2 text-slate-300">C2C GEO 投放撮合平台 · MVP v1.1</p>
      </div>
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle>进入工作台</CardTitle>
          <p className="text-sm text-muted-foreground">
            {isAuthenticated ? (
              <>
                已登录：{user.displayName}（{user.phone ?? user.role}）
                <Link to={roleHome(user.role)} className="ml-2 text-primary hover:underline">
                  进入 →
                </Link>
              </>
            ) : (
              <>请先手机号登录；演示也可快速选择角色（自动模拟登录）</>
            )}
          </p>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          {roles.map((r) => (
            <button
              key={r.role}
              type="button"
              onClick={() => void login(
                r.role === 'publisher'
                  ? '13800000001'
                  : r.role === 'provider'
                    ? '13900000002'
                    : '13800000000',
                r.role,
              )}
              className="rounded-lg border p-4 text-left transition-colors hover:border-primary hover:bg-accent"
            >
              <p className="font-semibold">{r.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">{r.desc}</p>
            </button>
          ))}
        </CardContent>
        <CardContent className="flex flex-wrap gap-2 border-t pt-4">
          <Button asChild>
            <Link to="/auth/login">手机号登录 / 注册</Link>
          </Button>
          {isAuthenticated && (
            <Button variant="secondary" asChild>
              <Link to={roleHome(user.role)}>进入当前角色首页</Link>
            </Button>
          )}
        </CardContent>
      </Card>
      <p className="mt-6 max-w-lg text-center text-xs text-slate-400">
        主链路：注册 → 品牌 → 免费 GEO 分析 → AI 计划 → 发布任务 → 接单交付 → 验收
      </p>
    </div>
  )
}
