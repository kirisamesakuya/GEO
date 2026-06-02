import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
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
import { websiteOrderApi } from '@/api/website-order-api'
import { useMockDb } from '@/contexts/mock-db-context'
import { useMvpData } from '@/contexts/mvp-data-context'
import { websiteOrderStatusLabel } from '@/lib/website-order-status'
import { formatDateTime } from '@/lib/utils'
import { statusLabel } from '@/lib/task-status'
import type { GeoAnalysisStatus, TaskStatus, WorkItem, WorkItemKind } from '@/types'

const GEO_STATUS_LABELS: Record<GeoAnalysisStatus, string> = {
  pending: '待分析',
  running: '分析中',
  success: '已完成',
  failed: '失败',
  partial_success: '部分成功',
}

const KIND_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'all', label: '全部类型' },
  { value: 'task', label: '投放任务' },
  { value: 'geo_analysis', label: 'GEO 分析' },
  { value: 'tech_order', label: '技术订单' },
]

function geoDetailUrl(id: string) {
  return `/platform/geo-analyses?highlight=${id}`
}

export default function PlatformWorkItemsPage() {
  const { tasks, loading: tasksLoading } = useMockDb()
  const { geoAnalyses, loading: geoLoading } = useMvpData()
  const [techOrders, setTechOrders] = useState<Awaited<ReturnType<typeof websiteOrderApi.list>>>([])
  const [techLoading, setTechLoading] = useState(true)
  const [kindFilter, setKindFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    void websiteOrderApi
      .list()
      .then(setTechOrders)
      .catch(() => setTechOrders([]))
      .finally(() => setTechLoading(false))
  }, [])

  const items = useMemo(() => {
    const taskItems: WorkItem[] = tasks.map((t) => ({
      id: t.id,
      kind: 'task' as WorkItemKind,
      kindLabel: '投放任务',
      brandId: t.brandId,
      brandName: t.brandName,
      title: t.title,
      status: t.status,
      statusLabel: statusLabel(t.status, 'platform_admin'),
      createdAt: `${t.scheduledDate} 00:00`,
      detailUrl: `/platform/orders?taskId=${t.id}`,
      publisherName: t.publisherName,
    }))

    const geoItems: WorkItem[] = geoAnalyses.map((g) => ({
      id: g.id,
      kind: 'geo_analysis' as WorkItemKind,
      kindLabel: 'GEO 分析',
      brandId: g.brandId,
      brandName: g.brandName,
      title: `${g.brandName} GEO 分析`,
      status: g.status,
      statusLabel: GEO_STATUS_LABELS[g.status] ?? g.status,
      createdAt: g.createdAt,
      detailUrl: geoDetailUrl(g.id),
      publisherName: undefined,
    }))

    const techItems: WorkItem[] = techOrders.map((o) => ({
      id: o.id,
      kind: 'tech_order' as WorkItemKind,
      kindLabel: '技术订单',
      brandId: o.brandId,
      brandName: o.brandName ?? o.brandId,
      title: `${o.brandName ?? '网站'} · ${o.pageType}`,
      status: o.status,
      statusLabel: websiteOrderStatusLabel(o.status),
      createdAt: o.createdAt,
      detailUrl: `/platform/website-orders?highlight=${o.id}`,
      publisherName: o.publisherName,
    }))

    return [...taskItems, ...geoItems, ...techItems].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    )
  }, [tasks, geoAnalyses, techOrders])

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (kindFilter !== 'all' && item.kind !== kindFilter) return false
      if (statusFilter !== 'all' && item.status !== statusFilter) return false
      if (!search.trim()) return true
      const q = search.toLowerCase()
      return (
        item.id.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.brandName.toLowerCase().includes(q) ||
        (item.publisherName?.toLowerCase().includes(q) ?? false)
      )
    })
  }, [items, kindFilter, statusFilter, search])

  const statusOptions = useMemo(() => {
    const set = new Set<string>()
    items.forEach((i) => set.add(i.status))
    return [
      { value: 'all', label: '全部状态' },
      ...Array.from(set).map((s) => {
        const sample = items.find((i) => i.status === s)
        return { value: s, label: sample?.statusLabel ?? s }
      }),
    ]
  }, [items])

  const loading = tasksLoading || geoLoading || techLoading

  if (loading) return <p className="text-muted-foreground">加载任务与报告…</p>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">任务与报告</h1>
        <p className="text-muted-foreground">统一查看投放任务、GEO 分析与技术订单（v1.2）</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">投放任务</p>
            <p className="text-3xl font-bold">{tasks.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">GEO 分析</p>
            <p className="text-3xl font-bold">{geoAnalyses.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">技术订单</p>
            <p className="text-3xl font-bold">{techOrders.length}</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-4">
        <div className="space-y-1">
          <Label className="text-xs">类型</Label>
          <Select value={kindFilter} onValueChange={setKindFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {KIND_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">状态</Label>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statusOptions.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-[200px] flex-1 space-y-1">
          <Label className="text-xs">搜索</Label>
          <Input
            placeholder="任务 ID、标题、品牌、商家…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">全部（{filtered.length}）</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>类型</TableHead>
                <TableHead>品牌</TableHead>
                <TableHead>标题</TableHead>
                <TableHead>商家</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>日期</TableHead>
                <TableHead>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">
                    暂无记录
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((item) => (
                  <TableRow key={`${item.kind}-${item.id}`}>
                    <TableCell>{item.kindLabel}</TableCell>
                    <TableCell>{item.brandName}</TableCell>
                    <TableCell className="font-medium">{item.title}</TableCell>
                    <TableCell>{item.publisherName ?? '—'}</TableCell>
                    <TableCell>
                      {item.kind === 'task' ? (
                        <StatusBadge status={item.status as TaskStatus} role="platform_admin" />
                      ) : (
                        <span className="text-sm">{item.statusLabel}</span>
                      )}
                    </TableCell>
                    <TableCell>{formatDateTime(item.createdAt)}</TableCell>
                    <TableCell>
                      <Link to={item.detailUrl} className="text-sm text-primary hover:underline">
                        {item.kind === 'tech_order'
                          ? '处理订单'
                          : item.kind === 'geo_analysis'
                            ? '查看报告'
                            : '查看详情'}
                      </Link>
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
