import { Link, Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { FileText, Globe, Home, User } from 'lucide-react'
import { setApiClientChannel } from '@/api/client'
import { cn } from '@/lib/utils'
import { useAuth } from '@/contexts/auth-context'

const tabs = [
  { to: '/miniapp/home', label: '首页', icon: Home },
  { to: '/miniapp/articles', label: '任务', icon: FileText },
  { to: '/miniapp/geo', label: 'GEO', icon: Globe },
  { to: '/miniapp/me', label: '我的', icon: User },
] as const

export function MiniappShell() {
  const location = useLocation()
  const { user } = useAuth()

  useEffect(() => {
    setApiClientChannel('miniapp')
    return () => setApiClientChannel(null)
  }, [])

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col bg-background">
      <header className="sticky top-0 z-40 border-b bg-card px-4 py-3">
        <div className="flex items-center justify-between">
          <h1 className="text-base font-bold text-primary">GEO 投放助手</h1>
          <span className="text-xs text-muted-foreground">小程序 · {user.displayName}</span>
        </div>
      </header>
      <main className="flex-1 overflow-y-auto p-4 pb-24">
        <Outlet />
      </main>
      <nav className="fixed bottom-0 left-1/2 z-50 w-full max-w-md -translate-x-1/2 border-t bg-card">
        <div className="grid grid-cols-4">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const active = location.pathname.startsWith(tab.to)
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={cn(
                  'flex flex-col items-center gap-0.5 py-2.5 text-[11px]',
                  active ? 'text-primary font-medium' : 'text-muted-foreground',
                )}
              >
                <Icon className="h-5 w-5" />
                {tab.label}
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
