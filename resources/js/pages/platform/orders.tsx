import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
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
import { formatCurrency } from '@/lib/utils'
import { platformApi } from '@/api/platform-api'
import { useMockDb } from '@/contexts/mock-db-context'
import type { Task, TaskStatus } from '@/types'

const STATUS_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'all', label: '全部状态' },
  { value: 'open', label: '待接单' },
  { value: 'delivering', label: '交付中' },
  { value: 'submitted', label: '待验收' },
  { value: 'revision', label: '返修中' },
  { value: 'dispute', label: '争议中' },
  { value: 'completed', label: '已完成' },
]

export default function PlatformOrdersPage() {
  const { tasks, loading, refetch } = useMockDb()
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Task | undefined>()
  const [interveneReason, setInterveneReason] = useState('交付异常，平台介入协调')

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false
      if (!search.trim()) return true
      const q = search.toLowerCase()
      return (
        t.id.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.projectName?.toLowerCase().includes(q) ||
        (t.publisherName?.toLowerCase().includes(q) ?? false)
      )
    })
  }, [tasks, statusFilter, search])

  const intervene = async () => {
    if (!selected) return
    if (!interveneReason.trim()) {
      alert('请填写介入原因')
      return
    }
    await platformApi.interveneTask(selected.id, interveneReason)
    await refetch()
    alert('已标记为争议，请到争议处理页裁定')
  }

  if (loading) return <p className="text-muted-foreground">加载订单…</p>

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">订单监控</h1>
      <div className="flex flex-wrap gap-4">
        <div className="space-y-1">
          <Label className="text-xs">状态筛选</Label>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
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
        <div className="min-w-[200px] flex-1 space-y-1">
          <Label className="text-xs">搜索</Label>
          <Input
            placeholder="任务 ID、标题、项目、发布方"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>订单 ID</TableHead>
                  <TableHead>项目</TableHead>
                  <TableHead>发布方</TableHead>
                  <TableHead>接单方</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>金额</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((t) => (
                  <TableRow
                    key={t.id}
                    className={`cursor-pointer ${selected?.id === t.id ? 'bg-accent/50' : ''}`}
                    onClick={() => setSelected(t)}
                  >
                    <TableCell>{t.id}</TableCell>
                    <TableCell>{t.projectName ?? t.brandName}</TableCell>
                    <TableCell>{t.publisherName}</TableCell>
                    <TableCell>{t.assigneeName ?? '—'}</TableCell>
                    <TableCell>
                      <StatusBadge status={t.status} role="platform_admin" />
                    </TableCell>
                    <TableCell>{formatCurrency(t.budget)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        {selected && (
          <Card className="h-fit">
            <CardHeader>
              <CardTitle className="text-base">{selected.title}</CardTitle>
              <p className="text-xs text-muted-foreground">
                {selected.id} · {selected.projectName ?? selected.brandName}
              </p>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p>
                发布方 {selected.publisherName} · 接单方 {selected.assigneeName ?? '未分配'} ·{' '}
                {formatCurrency(selected.budget)}
              </p>
              <div>
                <p className="font-medium">交付物</p>
                {selected.deliverables?.length ? (
                  <ul className="mt-1 list-inside list-disc text-muted-foreground">
                    {selected.deliverables.map((d) => (
                      <li key={d.id}>
                        v{d.version}：{d.links.join(', ') || '无链接'} — {d.note}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground">暂无交付记录</p>
                )}
              </div>
              {selected.status === 'dispute' && (
                <Button size="sm" asChild>
                  <Link to="/platform/disputes">去争议裁定</Link>
                </Button>
              )}
              {(['open', 'assigned', 'delivering', 'submitted', 'revision'] as TaskStatus[]).includes(
                selected.status,
              ) && (
                <div className="space-y-2 rounded border p-3">
                  <Label className="text-xs">平台介入</Label>
                  <Input value={interveneReason} onChange={(e) => setInterveneReason(e.target.value)} />
                  <Button size="sm" variant="destructive" onClick={() => void intervene()}>
                    发起平台介入
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
