import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { StatCard } from '@/components/geo/stat-card'
import { useMockDb } from '@/contexts/mock-db-context'

export default function PlatformDashboardPage() {
  const { dashboard: d, loading } = useMockDb()
  if (loading) return <p className="text-muted-foreground">加载看板…</p>
  const sum = d.open + d.delivering + d.submitted + d.revision + d.dispute

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">平台运营看板</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="待接单" value={d.open} />
        <StatCard label="交付中" value={d.delivering} />
        <StatCard label="待验收" value={d.submitted} highlight />
        <StatCard label="返修中" value={d.revision} />
        <StatCard label="争议中" value={d.dispute} />
        <StatCard label="进行中合计" value={d.inProgressTotal} highlight />
      </div>
      <p className="text-xs text-muted-foreground">
        拆解加总：{sum}（看板展示 {d.inProgressTotal}，口径：待接单+交付中+待验收+返修中+争议中）
      </p>
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">入驻审核</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-primary">{d.pendingOnboarding}</p>
            <p className="text-sm text-muted-foreground">待处理申请</p>
            <Button className="mt-4" size="sm" asChild>
              <Link to="/platform/onboarding">去审核</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">订单监控</CardTitle>
          </CardHeader>
          <CardContent>
            <Button size="sm" asChild>
              <Link to="/platform/orders">查看全部订单</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">争议处理</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{d.dispute}</p>
            <Button className="mt-4" size="sm" variant="outline" asChild>
              <Link to="/platform/disputes">处理争议</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
