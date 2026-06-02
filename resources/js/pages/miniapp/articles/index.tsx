import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { StatusBadge } from '@/components/geo/status-badge'
import { useMockDb } from '@/contexts/mock-db-context'
import { websiteOrderApi, type WebsiteOrder } from '@/api/website-order-api'
import { useEffect, useState } from 'react'
import type { TaskStatus } from '@/types'

const ORDER_STATUS: Record<string, string> = {
  draft: '草稿',
  material_submitted: '已提交材料',
  revision_requested: '修改中',
  deploy_requested: '待部署',
  internal_processing: '内部处理',
  deployed: '已部署',
}

export default function MiniappArticlesPage() {
  const { tasks, loading } = useMockDb()
  const [orders, setOrders] = useState<WebsiteOrder[]>([])

  useEffect(() => {
    void websiteOrderApi.list().then(setOrders).catch(() => setOrders([]))
  }, [])

  const freeArticles = tasks.filter((t) => t.type === 'free_article')

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">任务</h2>
        <Button size="sm" asChild>
          <Link to="/miniapp/articles/create">
            <Plus className="mr-1 h-3 w-3" />
            文章
          </Link>
        </Button>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-medium text-muted-foreground">免费文章</h3>
        {loading ? (
          <p className="text-sm text-muted-foreground">加载中…</p>
        ) : freeArticles.length === 0 ? (
          <p className="text-sm text-muted-foreground">暂无任务</p>
        ) : (
          freeArticles.map((t) => (
            <Link key={t.id} to={`/miniapp/articles/${t.id}`}>
              <Card>
                <CardContent className="flex items-center justify-between gap-2 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{t.title}</p>
                    <p className="text-xs text-muted-foreground">{t.brandName}</p>
                  </div>
                  <StatusBadge status={t.status as TaskStatus} role="publisher" />
                </CardContent>
              </Card>
            </Link>
          ))
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-muted-foreground">网站订单</h3>
          <Button size="sm" variant="outline" asChild>
            <Link to="/miniapp/orders/create">新建</Link>
          </Button>
        </div>
        {orders.length === 0 ? (
          <p className="text-sm text-muted-foreground">暂无网站订单</p>
        ) : (
          orders.map((o) => (
            <Link key={o.id} to={`/miniapp/orders/${o.id}`}>
              <Card>
                <CardContent className="flex items-center justify-between p-3">
                  <div>
                    <p className="font-medium">{o.pageType}</p>
                    <p className="text-xs text-muted-foreground">{o.brandName}</p>
                  </div>
                  <Badge variant="secondary">{ORDER_STATUS[o.status] ?? o.status}</Badge>
                </CardContent>
              </Card>
            </Link>
          ))
        )}
      </div>
    </div>
  )
}
