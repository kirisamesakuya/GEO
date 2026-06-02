import { Link } from 'react-router-dom'
import { ChevronRight, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useAuth } from '@/contexts/auth-context'
import { useMvpData } from '@/contexts/mvp-data-context'

export default function MiniappMePage() {
  const { user, logout } = useAuth()
  const { activeBrands } = useMvpData()

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-4">
          <p className="font-medium">{user.displayName}</p>
          <p className="text-sm text-muted-foreground">{user.phone ?? '—'}</p>
        </CardContent>
      </Card>

      <div className="space-y-2">
        <h3 className="text-sm font-medium text-muted-foreground">品牌资料</h3>
        {activeBrands.length === 0 ? (
          <p className="text-sm text-muted-foreground">暂无品牌</p>
        ) : (
          activeBrands.map((b) => (
            <Link key={b.id} to={`/miniapp/brands/${b.id}`}>
              <Card>
                <CardContent className="flex items-center justify-between p-3">
                  <div>
                    <p className="font-medium">{b.name}</p>
                    <p className="text-xs text-muted-foreground">{b.industry}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </CardContent>
              </Card>
            </Link>
          ))
        )}
      </div>

      <Link to="/publisher/tasks">
        <Button variant="outline" className="w-full">
          打开 Web 完整版
        </Button>
      </Link>

      <Button variant="ghost" className="w-full text-muted-foreground" onClick={logout}>
        <LogOut className="mr-2 h-4 w-4" />
        退出登录
      </Button>
    </div>
  )
}
