import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatCurrency, formatProjectPeriod } from '@/lib/utils'
import { useMockDb } from '@/contexts/mock-db-context'

export default function PublisherProjectsPage() {
  const { projects, loading } = useMockDb()
  if (loading) return <p className="text-muted-foreground">加载项目…</p>
  return (
    <div className="space-y-6">
      <Card className="border-muted bg-muted/30">
        <CardContent className="pt-6 text-sm text-muted-foreground">
          v1.2 起投放以「品牌 + 任务/订单」为主路径。项目工作台保留用于历史数据与 AI 投放计划，新任务请从
          <Link to="/publisher/create" className="mx-1 text-primary hover:underline">
            创建任务/订单
          </Link>
          或
          <Link to="/publisher/tasks" className="mx-1 text-primary hover:underline">
            任务订单
          </Link>
          发起。
        </CardContent>
      </Card>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">历史项目</h1>
          <p className="text-muted-foreground">查看历史项目预算与 AI 计划（非必经路径）</p>
        </div>
        <Button asChild>
          <Link to="/publisher/projects/create">
            <Plus className="mr-1 h-4 w-4" />
            创建项目
          </Link>
        </Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {projects.map((p) => (
          <Card key={p.id} className="transition-shadow hover:shadow-md">
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between">
                <CardTitle className="text-lg">
                  <Link to={`/publisher/projects/${p.id}`} className="hover:text-primary">
                    {p.name}
                  </Link>
                </CardTitle>
                <Badge variant={p.status === 'active' ? 'success' : 'secondary'}>
                  {p.status === 'active' ? '进行中' : p.status}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                {p.industry} · {p.city} · {formatProjectPeriod(p.startDate, p.endDate)}
              </p>
            </CardHeader>
            <CardContent className="grid grid-cols-3 gap-2 text-sm">
              <div>
                <p className="text-muted-foreground">总预算</p>
                <p className="font-semibold">{formatCurrency(p.totalBudget)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">已冻结</p>
                <p className="font-semibold">{formatCurrency(p.frozenBudget)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">可用</p>
                <p className="font-semibold text-primary">{formatCurrency(p.availableBudget)}</p>
              </div>
            </CardContent>
            <CardContent className="pt-0">
              <Button variant="outline" size="sm" asChild>
                <Link to={`/publisher/projects/${p.id}`}>进入工作台</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
