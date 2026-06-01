import { Link, Outlet, useLocation } from 'react-router-dom'
import { Bell, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { useAuth } from '@/contexts/auth-context'
import type { UserRole } from '@/types'

export interface NavItem {
  label: string
  to: string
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
  const location = useLocation()

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 flex h-14 items-center gap-6 border-b bg-card px-6">
        <Link to="/" className="text-lg font-bold text-primary">
          GEO投放助手
        </Link>
        <span className="text-sm text-muted-foreground">{portalLabel}</span>
        <div className="relative max-w-md flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="搜索项目、任务、内容资产…" />
        </div>
        <div className="ml-auto flex items-center gap-3">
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
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  'block rounded-md px-3 py-2 text-sm transition-colors',
                  location.pathname.startsWith(item.to)
                    ? 'bg-accent font-medium text-accent-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export const publisherNav: NavItem[] = [
  { label: '我的品牌', to: '/publisher/brands' },
  { label: '算力账户', to: '/publisher/compute' },
  { label: 'GEO 分析', to: '/publisher/geo-analysis' },
  { label: '我的项目', to: '/publisher/projects' },
  { label: '任务订单', to: '/publisher/tasks' },
]

export const providerNav: NavItem[] = [
  { label: '任务大厅', to: '/provider/marketplace' },
  { label: '我的订单', to: '/provider/orders' },
  { label: '资源管理', to: '/provider/resources' },
]

export const platformNav: NavItem[] = [
  { label: '运营看板', to: '/platform/dashboard' },
  { label: '商家账号', to: '/platform/publishers' },
  { label: 'GEO 分析监控', to: '/platform/geo-analyses' },
  { label: '算力记录', to: '/platform/compute' },
  { label: '入驻审核', to: '/platform/onboarding' },
  { label: '订单监控', to: '/platform/orders' },
  { label: '争议处理', to: '/platform/disputes' },
  { label: '基础配置', to: '/platform/config' },
]

export function roleHome(role: UserRole): string {
  switch (role) {
    case 'publisher':
      return '/publisher/projects'
    case 'provider':
      return '/provider/marketplace'
    case 'platform_admin':
      return '/platform/dashboard'
  }
}
