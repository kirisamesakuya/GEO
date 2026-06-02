import { Link, Outlet, useLocation } from 'react-router-dom'
import { ArrowRight, Bell, Search, Sparkles, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn, formatCurrency } from '@/lib/utils'
import { useAuth } from '@/contexts/auth-context'
import { useMockDb } from '@/contexts/mock-db-context'
import { useMvpData } from '@/contexts/mvp-data-context'
import type { UserRole } from '@/types'

export interface NavItem {
  label: string
  to: string
  featured?: boolean
}

export function PortalShell({
  portalLabel,
  navItems,
  primaryAction,
}: {
  portalLabel: string
  navItems: NavItem[]
  primaryAction?: { label: string; to: string }
}) {
  const { user } = useAuth()
  const { publisherWallet } = useMockDb()
  const { computeBalance } = useMvpData()
  const location = useLocation()
  const showPublisherAccount = user.role === 'publisher' && publisherWallet
  const featuredItems = navItems.filter((item) => item.featured === true)
  const regularNavItems = navItems.filter((item) => item.featured !== true)
  const accountActive =
    location.pathname.startsWith('/publisher/account') ||
    location.pathname.startsWith('/publisher/wallet') ||
    location.pathname.startsWith('/publisher/compute')

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 flex h-14 items-center gap-6 border-b bg-card px-6">
        <Link to="/" className="text-lg font-bold text-primary">
          GEO投放助手
        </Link>
        <span className="text-sm text-muted-foreground">{portalLabel}</span>
        <div className="relative max-w-md flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="搜索品牌、任务、报告…" />
        </div>
        <div className="ml-auto flex items-center gap-3">
          {showPublisherAccount && (
            <Button variant="outline" size="sm" asChild>
              <Link to="/publisher/account">账户充值</Link>
            </Button>
          )}
          <Button variant="ghost" size="icon" aria-label="通知">
            <Bell className="h-4 w-4" />
          </Button>
          <span className="text-sm font-medium">{user.displayName}</span>
        </div>
      </header>
      <div className="flex">
        <aside className="w-56 shrink-0 border-r bg-card p-4 min-h-[calc(100vh-3.5rem)]">
          {primaryAction && (
            <Button className="mb-4 w-full" asChild>
              <Link to={primaryAction.to}>{primaryAction.label}</Link>
            </Button>
          )}
          <nav className="space-y-1">
            {regularNavItems.map((item) => {
              const active = location.pathname.startsWith(item.to)
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    'block rounded-md px-3 py-2 text-sm transition-colors',
                    active
                      ? 'bg-accent font-medium text-accent-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>
          {featuredItems.map((item) => {
            const active = location.pathname.startsWith(item.to)
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  'group mt-3 block rounded-xl border p-3 text-foreground transition-all',
                  'bg-gradient-to-br from-violet-500/15 via-fuchsia-500/10 to-cyan-500/15',
                  'hover:-translate-y-0.5 hover:shadow-md hover:shadow-primary/10',
                  active && 'ring-2 ring-primary/40',
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="rounded-full bg-primary/15 p-1.5 text-primary">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-primary transition-transform group-hover:translate-x-0.5" />
                </div>
                <p className="mt-2 text-sm font-semibold leading-snug">{item.label}</p>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-primary/15">
                  <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-primary/70 to-cyan-500/70" />
                </div>
              </Link>
            )
          })}
          {showPublisherAccount && (
            <Link
              to="/publisher/account"
              className={cn(
                'mt-6 block rounded-lg border bg-accent/30 p-3 transition-colors hover:bg-accent/50',
                accountActive && 'ring-2 ring-primary/30',
              )}
            >
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Wallet className="h-3.5 w-3.5" />
                账户余额
              </div>
              <p className="mt-1 text-sm font-semibold text-primary">
                投放 {formatCurrency(publisherWallet.accountTotalAvailable)}
              </p>
              <p className="text-sm font-semibold">
                算力 {formatCurrency(computeBalance)}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">点击查看 · 充值</p>
            </Link>
          )}
        </aside>
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export const publisherNav: NavItem[] = [
  { label: '数据驾驶舱', to: '/publisher/dashboard' },
  { label: '任务订单', to: '/publisher/tasks' },
  { label: '免费 GEO 文章', to: '/publisher/free-geo-articles', featured: true },
  { label: '网站订单', to: '/publisher/website-orders' },
  { label: '我的品牌', to: '/publisher/brands' },
  { label: 'GEO 分析', to: '/publisher/geo-analysis' },
  { label: '账户中心', to: '/publisher/account' },
  { label: '历史项目', to: '/publisher/projects' },
]

export const providerNav: NavItem[] = [
  { label: '任务大厅', to: '/provider/marketplace' },
  { label: '我的订单', to: '/provider/orders' },
  { label: '资源管理', to: '/provider/resources' },
]

export const platformNav: NavItem[] = [
  { label: '运营看板', to: '/platform/dashboard' },
  { label: '任务与报告', to: '/platform/work-items' },
  { label: '免费 GEO 文章', to: '/platform/free-geo-articles', featured: true },
  { label: 'Hermes 监控', to: '/platform/hermes' },
  { label: '网站技术订单', to: '/platform/website-orders' },
  { label: '商家账号', to: '/platform/publishers' },
  { label: 'GEO 分析监控', to: '/platform/geo-analyses' },
  { label: '报告标识', to: '/platform/geo-report-branding' },
  { label: '算力记录', to: '/platform/compute' },
  { label: '入驻审核', to: '/platform/onboarding' },
  { label: '订单监控', to: '/platform/orders' },
  { label: '争议处理', to: '/platform/disputes' },
  { label: '基础配置', to: '/platform/config' },
]

export function roleHome(
  role: UserRole,
  opts?: { providerApproved?: boolean },
): string {
  switch (role) {
    case 'publisher':
      return '/publisher/dashboard'
    case 'provider':
      return opts?.providerApproved === true
        ? '/provider/marketplace'
        : '/provider/onboarding'
    case 'platform_admin':
      return '/platform/dashboard'
  }
}
