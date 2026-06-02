import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, FileText, Globe, LayoutTemplate } from 'lucide-react'
import { setApiClientChannel } from '@/api/client'
import { websiteOrderApi, type WebsiteOrder } from '@/api/website-order-api'
import { Card, CardContent } from '@/components/ui/card'
import { useMockDb } from '@/contexts/mock-db-context'
import { useMvpData } from '@/contexts/mvp-data-context'
import { websiteOrderStatusLabel } from '@/lib/website-order-status'

const shortcuts = [
  { icon: FileText, label: '免费文章', desc: '创建并确认发布', to: '/miniapp/articles/create' },
  { icon: Globe, label: 'GEO 分析', desc: '查看分析报告', to: '/miniapp/geo' },
  { icon: LayoutTemplate, label: '网站订单', desc: '上传材料', to: '/miniapp/orders/create' },
]

export default function MiniappHomePage() {
  const { tasks, loading: tasksLoading } = useMockDb()
  const { geoAnalyses, activeBrands } = useMvpData()
  const [websiteOrders, setWebsiteOrders] = useState<WebsiteOrder[]>([])

  useEffect(() => {
    setApiClientChannel('miniapp')
  }, [])

  useEffect(() => {
    void websiteOrderApi.list().then(setWebsiteOrders).catch(() => setWebsiteOrders([]))
  }, [])

  const freeArticles = tasks.filter((t) => t.type === 'free_article')
  const pendingArticles = freeArticles.filter((t) =>
    ['generating', 'pending_confirm', 'hermes_pending', 'publishing'].includes(t.status),
  )
  const geoReady = geoAnalyses.filter((g) => g.status === 'success' || g.status === 'partial_success')
  const pendingWebsite = websiteOrders.filter((o) =>
    ['ai_generating', 'pending_confirm', 'need_material', 'acceptance_pending'].includes(o.status),
  )

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold">你好，欢迎回来</h2>
        <p className="text-sm text-muted-foreground">轻量操作，与 Web 端数据同步</p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold">{activeBrands.length}</p>
            <p className="text-[11px] text-muted-foreground">品牌</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold">{pendingArticles.length}</p>
            <p className="text-[11px] text-muted-foreground">进行中任务</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold">{geoReady.length}</p>
            <p className="text-[11px] text-muted-foreground">可用报告</p>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-medium text-muted-foreground">快捷入口</h3>
        {shortcuts.map((s) => {
          const Icon = s.icon
          return (
            <Link key={s.to} to={s.to}>
              <Card className="transition-colors hover:bg-accent/40">
                <CardContent className="flex items-center gap-3 p-3">
                  <div className="rounded-lg bg-primary/10 p-2 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{s.label}</p>
                    <p className="text-xs text-muted-foreground">{s.desc}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>

      {!tasksLoading && (pendingArticles.length > 0 || pendingWebsite.length > 0) && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-muted-foreground">待处理</h3>
          {pendingArticles.slice(0, 2).map((t) => (
            <Link key={t.id} to={`/miniapp/articles/${t.id}`}>
              <Card>
                <CardContent className="p-3 text-sm">
                  <p className="font-medium">{t.title}</p>
                  <p className="text-xs text-muted-foreground">{t.brandName} · {t.status}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
          {pendingWebsite.slice(0, 2).map((o) => (
            <Link key={o.id} to={`/miniapp/orders/${o.id}`}>
              <Card>
                <CardContent className="p-3 text-sm">
                  <p className="font-medium">网站订单 · {o.brandName}</p>
                  <p className="text-xs text-muted-foreground">{websiteOrderStatusLabel(o.status)}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <p className="text-center text-[11px] text-muted-foreground">
        Hermes 发布由本地客户端执行，小程序仅查看状态
      </p>
    </div>
  )
}
