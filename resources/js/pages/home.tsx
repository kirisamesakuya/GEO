import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/contexts/auth-context'
import { demoApi } from '@/api/demo-actions'
import { roleHome } from '@/layouts/portal-shell'
import { cn } from '@/lib/utils'
import type { UserRole } from '@/types'

/** 接单端演示专用手机号（每次进入恢复未入驻） */
export const PROVIDER_DEMO_PHONE = '13900000004'

type DemoEntry = {
  id: string
  role: UserRole
  phone: string
  title: string
  desc: string
  providerApproved?: boolean
  resetOnEnter?: boolean
}

const demoEntries: DemoEntry[] = [
  {
    id: 'publisher',
    role: 'publisher',
    phone: '13800000001',
    title: '发布端',
    desc: '品牌 · 免费文章 · GEO 报告 · 网站部署',
  },
  {
    id: 'provider-demo',
    role: 'provider',
    phone: PROVIDER_DEMO_PHONE,
    title: '接单端',
    desc: '未入驻 · 体验完整入驻申请流程',
    providerApproved: false,
    resetOnEnter: true,
  },
  {
    id: 'platform',
    role: 'platform_admin',
    phone: '13800000000',
    title: '平台端',
    desc: '审核入驻、监控、争议裁定',
  },
]

export default function HomePage() {
  const { user, isAuthenticated, login, logout } = useAuth()
  const [pickedDemoId, setPickedDemoId] = useState<string | null>(null)
  const [entering, setEntering] = useState(false)
  const navigate = useNavigate()

  const activeDemoId = isAuthenticated
    ? (demoEntries.find((e) => e.phone === user.phone)?.id ?? null)
    : pickedDemoId

  const enterDemo = async (entry: DemoEntry) => {
    setPickedDemoId(entry.id)
    setEntering(true)
    try {
      if (entry.resetOnEnter) {
        if (isAuthenticated) logout()
        await demoApi.resetProviderOnboarding(entry.phone)
      }
      await login(entry.phone, entry.role)
      navigate(
        roleHome(entry.role, {
          providerApproved: entry.providerApproved,
        }),
      )
    } catch (e) {
      setEntering(false)
      alert(e instanceof Error ? e.message : '进入演示失败')
    } finally {
      setEntering(false)
    }
  }

  const homePath = roleHome(user.role, {
    providerApproved: user.providerApproved,
  })

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 p-8">
      <div className="mb-8 text-center text-white">
        <h1 className="text-3xl font-bold tracking-wide">GEO 投放助手</h1>
        <p className="mt-2 text-slate-300">AI GEO 增长交付平台 · MVP v1.2</p>
      </div>
      <Card className="w-full max-w-3xl">
        <CardHeader>
          <CardTitle>进入工作台</CardTitle>
          <p className="text-sm text-muted-foreground">
            {isAuthenticated ? (
              <>
                已登录：{user.displayName}（{user.phone ?? user.role}）
                <Link to={homePath} className="ml-2 text-primary hover:underline">
                  进入 →
                </Link>
              </>
            ) : (
              <>演示入口将自动模拟登录；接单端每次进入均从「未入驻」开始</>
            )}
          </p>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          {demoEntries.map((entry) => {
            const selected = activeDemoId === entry.id
            return (
              <button
                key={entry.id}
                type="button"
                disabled={entering}
                aria-pressed={selected}
                onClick={() => void enterDemo(entry)}
                className={cn(
                  'rounded-lg border p-4 text-left transition-colors hover:border-primary hover:bg-accent disabled:opacity-60',
                  selected &&
                    'border-primary bg-accent shadow-sm ring-2 ring-primary/40',
                )}
              >
                <p className={cn('font-semibold', selected && 'text-primary')}>
                  {entry.title}
                  {entry.providerApproved === false && (
                    <span className="ml-2 text-xs font-normal text-amber-600">未入驻</span>
                  )}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{entry.desc}</p>
              </button>
            )
          })}
        </CardContent>
        <CardContent className="flex flex-wrap gap-2 border-t pt-4">
          <Button asChild>
            <Link to="/auth/login">手机号登录 / 注册</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/miniapp/login">小程序 H5 入口</Link>
          </Button>
          {isAuthenticated && (
            <Button variant="secondary" asChild>
              <Link to={homePath}>进入工作台</Link>
            </Button>
          )}
          {isAuthenticated && (
            <>
              <Button variant="outline" asChild>
                <Link to="/">切换账号</Link>
              </Button>
              <Button variant="ghost" onClick={logout}>
                退出登录
              </Button>
            </>
          )}
        </CardContent>
      </Card>
      {!isAuthenticated && (
        <p className="mt-6 max-w-lg text-center text-xs text-slate-400">
          已入驻接单演示请用手机号 13900000002 走「手机号登录 / 注册」
        </p>
      )}
    </div>
  )
}
