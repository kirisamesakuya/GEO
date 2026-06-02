import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ChevronRight,
  FileText,
  Globe,
  LayoutGrid,
  Plus,
  Wallet,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { StatCard } from '@/components/geo/stat-card'
import { useMockDb } from '@/contexts/mock-db-context'
import { useMvpData } from '@/contexts/mvp-data-context'
import {
  buildPublisherDashboardStats,
  buildPublisherTodos,
  kpiTasksLink,
  type DashboardRange,
} from '@/lib/publisher-dashboard'
import { cn, formatCurrency } from '@/lib/utils'

const RANGE_LABEL: Record<DashboardRange, string> = {
  today: '今天',
  '7d': '近 7 天',
  all: '累计',
}

const GEO_STATUS_LABEL: Record<string, string> = {
  pending: '排队中',
  running: '分析中',
  success: '成功',
  partial_success: '部分成功',
  failed: '失败',
}

const shortcuts = [
  { icon: Plus, label: '创建任务/订单', desc: '发布新需求', to: '/publisher/create' },
  { icon: Globe, label: 'GEO 分析', desc: '发起品牌分析', to: '/publisher/geo-analysis' },
  { icon: Wallet, label: '账户充值', desc: '投放预算与算力', to: '/publisher/account' },
  { icon: LayoutGrid, label: '历史项目', desc: '项目工作台', to: '/publisher/projects' },
]

export default function PublisherDashboardPage() {
  const { tasks, projects, publisherWallet, loading, error, apiOnline } = useMockDb()
  const { activeBrands, geoAnalyses, computeBalance, loading: mvpLoading } = useMvpData()
  const [range, setRange] = useState<DashboardRange>('all')

  const stats = useMemo(
    () => buildPublisherDashboardStats(tasks, geoAnalyses, projects, range),
    [tasks, geoAnalyses, projects, range],
  )

  const todos = useMemo(() => buildPublisherTodos(tasks, range), [tasks, range])

  if (loading || mvpLoading) {
    return <p className="text-muted-foreground">加载数据驾驶舱…</p>
  }

  if (!apiOnline && error) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">数据驾驶舱</h1>
        <Card>
          <CardContent className="py-8 text-center text-sm text-destructive">{error}</CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">数据驾驶舱</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            投放与任务总览 · 当前统计：{RANGE_LABEL[range]}
          </p>
        </div>
        <Tabs value={range} onValueChange={(v) => setRange(v as DashboardRange)}>
          <TabsList>
            <TabsTrigger value="today">今天</TabsTrigger>
            <TabsTrigger value="7d">近 7 天</TabsTrigger>
            <TabsTrigger value="all">累计</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div>
        <p className="mb-2 text-xs font-medium text-muted-foreground">资金与资产（实时）</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="投放可用"
            value={formatCurrency(publisherWallet?.accountTotalAvailable ?? 0)}
            highlight
          />
          <StatCard label="算力余额" value={formatCurrency(computeBalance)} />
          <StatCard label="品牌数" value={activeBrands.length} />
          <StatCard label="进行中项目" value={stats.activeProjects} />
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-medium text-muted-foreground">
          任务漏斗 · {RANGE_LABEL[range]}
        </p>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {stats.kpis.map(({ group, count }) => (
            <Link key={group.id} to={kpiTasksLink(group.id)} className="block">
              <StatCard
                label={group.label}
                value={count}
                highlight={group.highlight}
                className="transition-colors hover:border-primary/50"
              />
            </Link>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base">GEO 分析 · {RANGE_LABEL[range]}</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/publisher/geo-analysis">全部</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg border p-3">
                <p className="text-2xl font-bold">{stats.geoTotal}</p>
                <p className="text-xs text-muted-foreground">分析次数</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-2xl font-bold text-primary">{stats.geoSuccess}</p>
                <p className="text-xs text-muted-foreground">可用报告</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-2xl font-bold">{stats.geoRunning}</p>
                <p className="text-xs text-muted-foreground">进行中</p>
              </div>
            </div>
            {stats.recentGeo.length === 0 ? (
              <p className="text-sm text-muted-foreground">该时段暂无 GEO 分析记录</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>品牌</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.recentGeo.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="font-medium">{a.brandName}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{GEO_STATUS_LABEL[a.status] ?? a.status}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="link" asChild>
                          <Link to={`/publisher/geo-analysis/${a.id}`}>查看</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base">待办 · {RANGE_LABEL[range]}</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/publisher/tasks">任务订单</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {todos.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">暂无待办事项</p>
            ) : (
              <ul className="space-y-2">
                {todos.map((item) => (
                  <li key={item.id}>
                    <Link
                      to={item.href}
                      className="flex items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-accent/50"
                    >
                      <FileText className="h-4 w-4 shrink-0 text-primary" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{item.title}</p>
                        <p className="text-xs text-muted-foreground">{item.subtitle}</p>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div>
        <p className="mb-2 text-xs font-medium text-muted-foreground">快捷入口</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {shortcuts.map((s) => {
            const Icon = s.icon
            return (
              <Link key={s.to} to={s.to}>
                <Card className={cn('h-full transition-colors hover:border-primary/40 hover:bg-accent/30')}>
                  <CardContent className="flex items-center gap-3 p-4">
                    <div className="rounded-lg bg-primary/10 p-2 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-medium">{s.label}</p>
                      <p className="text-xs text-muted-foreground">{s.desc}</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}
