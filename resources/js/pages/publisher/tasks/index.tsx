import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { StatusBadge } from '@/components/geo/status-badge'
import { PublisherTaskActionButtons } from '@/components/geo/task-action-buttons'
import { MVP_TASK_TYPES } from '@/lib/task-types'
import { formatCurrency, formatDate } from '@/lib/utils'
import { demoApi } from '@/api/demo-actions'
import { trackEvent } from '@/lib/analytics'
import { useMockDb } from '@/contexts/mock-db-context'
import { useMvpData } from '@/contexts/mvp-data-context'
import { getPublisherKpiById, PUBLISHER_KPI_GROUPS } from '@/lib/publisher-task-kpis'

const STATUS_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'all', label: '全部状态' },
  { value: 'draft', label: '草稿' },
  { value: 'generating', label: '生成中' },
  { value: 'pending_confirm', label: '待确认' },
  { value: 'confirmed', label: '已确认' },
  { value: 'hermes_pending', label: '待发布' },
  { value: 'publishing', label: '发布中' },
  { value: 'published', label: '已发布' },
  { value: 'publish_failed', label: '发布失败' },
  { value: 'failed', label: '生成失败' },
  { value: 'open', label: '待接单' },
  { value: 'quoted', label: '待选接单方' },
  { value: 'assigned', label: '已接单' },
  { value: 'delivering', label: '交付中' },
  { value: 'submitted', label: '待验收' },
  { value: 'revision', label: '返修中' },
  { value: 'completed', label: '已完成' },
  { value: 'cancelled', label: '已取消' },
  { value: 'dispute', label: '平台介入中' },
]

function initialStatusFilter(params: URLSearchParams): string {
  const kpi = params.get('kpi')
  if (kpi) {
    const group = getPublisherKpiById(kpi)
    if (group && group.statuses.length === 1) return group.statuses[0]
  }
  const status = params.get('status')
  if (status && STATUS_OPTIONS.some((o) => o.value === status)) return status
  return 'all'
}

function initialKpiFilter(params: URLSearchParams): string | null {
  const kpi = params.get('kpi')
  if (kpi && getPublisherKpiById(kpi)) return kpi
  return null
}

export default function PublisherTasksPage() {
  const [searchParams] = useSearchParams()
  const { tasks, loading, refetch } = useMockDb()
  const { activeBrands } = useMvpData()
  const [statusFilter, setStatusFilter] = useState(() => initialStatusFilter(searchParams))
  const [kpiFilter, setKpiFilter] = useState<string | null>(() => initialKpiFilter(searchParams))
  const [typeFilter, setTypeFilter] = useState('all')
  const [brandFilter, setBrandFilter] = useState('all')

  const activeKpi = kpiFilter ? getPublisherKpiById(kpiFilter) : undefined

  const filtered = useMemo(() => {
    return [...tasks]
      .filter((t) => {
        if (activeKpi && !activeKpi.statuses.includes(t.status)) return false
        if (!activeKpi && statusFilter !== 'all' && t.status !== statusFilter) return false
        if (typeFilter !== 'all' && t.type !== typeFilter) return false
        if (brandFilter !== 'all' && t.brandId !== brandFilter) return false
        return true
      })
      .sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate))
  }, [tasks, statusFilter, typeFilter, brandFilter, activeKpi])

  const kpis = useMemo(
    () =>
      PUBLISHER_KPI_GROUPS.map((g) => ({
        ...g,
        count: tasks.filter((t) => g.statuses.includes(t.status)).length,
      })),
    [tasks],
  )

  const clearKpiFilter = () => {
    setKpiFilter(null)
    setStatusFilter('all')
  }

  const defaultBrandId = activeBrands[0]?.id
  const createPaidHref = defaultBrandId
    ? `/publisher/tasks/create?category=paid&brandId=${defaultBrandId}`
    : '/publisher/create'

  if (loading) return <p className="text-muted-foreground">加载任务订单…</p>

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">任务订单</h1>
          <p className="text-muted-foreground">按品牌查看全部任务，支持类型与状态筛选</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link to="/publisher/create">创建入口</Link>
          </Button>
          <Button asChild>
            <Link to={createPaidHref}>
              <Plus className="mr-1 h-4 w-4" />
              付费投放任务
            </Link>
          </Button>
        </div>
      </div>

      {activeKpi && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-accent/30 px-3 py-2 text-sm">
          <span>
            驾驶舱筛选：<strong>{activeKpi.label}</strong>
          </span>
          <Button type="button" variant="ghost" size="sm" onClick={clearKpiFilter}>
            清除
          </Button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {kpis.map((kpi) => (
          <Card
            key={kpi.id}
            className={kpiFilter === kpi.id ? 'ring-2 ring-primary/40' : undefined}
          >
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">{kpi.label}</p>
              <p className="text-3xl font-bold">{kpi.count}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap gap-4">
        <div className="space-y-1">
          <Label className="text-xs">任务类型</Label>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部类型</SelectItem>
              {MVP_TASK_TYPES.map((t) => (
                <SelectItem key={t.value} value={t.value}>
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">状态筛选</Label>
          <Select
            value={statusFilter}
            onValueChange={(v) => {
              setStatusFilter(v)
              setKpiFilter(null)
            }}
          >
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">关联品牌</Label>
          <Select value={brandFilter} onValueChange={setBrandFilter}>
            <SelectTrigger className="w-[220px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部品牌</SelectItem>
              {activeBrands.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">全部任务（{filtered.length}）</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>品牌</TableHead>
                <TableHead>任务</TableHead>
                <TableHead>类型</TableHead>
                <TableHead>截止</TableHead>
                <TableHead>预算</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>接单方</TableHead>
                <TableHead>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground">
                    暂无任务，
                    <Link to="/publisher/create" className="mx-1 text-primary">
                      创建任务/订单
                    </Link>
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((task) => (
                  <TableRow key={task.id}>
                    <TableCell>
                      <Link
                        to={`/publisher/brands/${task.brandId}/edit`}
                        className="text-primary hover:underline"
                      >
                        {task.brandName}
                      </Link>
                    </TableCell>
                    <TableCell className="font-medium">
                      <Link
                        to={
                          task.type === 'free_article'
                            ? `/publisher/free-articles/${task.id}`
                            : `/publisher/tasks/${task.id}`
                        }
                        className="hover:text-primary"
                      >
                        {task.title}
                      </Link>
                    </TableCell>
                    <TableCell>{task.typeLabel}</TableCell>
                    <TableCell>{formatDate(task.dueDate)}</TableCell>
                    <TableCell>{formatCurrency(task.budget)}</TableCell>
                    <TableCell>
                      <StatusBadge status={task.status} role="publisher" />
                    </TableCell>
                    <TableCell>{task.assigneeName ?? '—'}</TableCell>
                    <TableCell>
                      <PublisherTaskActionButtons
                        task={task}
                        onPublish={async (taskId) => {
                          trackEvent('task_publish', { task_id: taskId })
                          await demoApi.publishTask(taskId)
                          await refetch()
                        }}
                        onWithdraw={async (taskId) => {
                          trackEvent('task_withdraw', { task_id: taskId })
                          await demoApi.withdrawTask(taskId)
                          await refetch()
                        }}
                        onDelete={async (taskId) => {
                          if (!confirm('确定删除该草稿任务？')) return
                          await demoApi.deleteTask(taskId)
                          await refetch()
                        }}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
