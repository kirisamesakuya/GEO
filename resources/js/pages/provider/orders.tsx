import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { StatusBadge } from '@/components/geo/status-badge'
import { RevisionBanner } from '@/components/geo/revision-banner'
import {
  ProviderOrderActionButtons,
  providerOrderStatuses,
} from '@/components/geo/task-action-buttons'
import { formatCurrency, formatDate } from '@/lib/utils'
import { useMockDb } from '@/contexts/mock-db-context'
import { demoApi } from '@/api/demo-actions'
import { trackEvent } from '@/lib/analytics'
import type { Task } from '@/types'

export default function ProviderOrdersPage() {
  const { tasks, loading, refetch } = useMockDb()
  const deliverFormRef = useRef<HTMLDivElement>(null)
  const myOrders = tasks.filter((t) => providerOrderStatuses().includes(t.status))
  const [deliverTask, setDeliverTask] = useState<Task | null>(null)
  const [link, setLink] = useState('https://example.com/delivery/new')
  const [note, setNote] = useState('已按验收标准完成交付')
  const [busy, setBusy] = useState(false)

  if (loading) return <p className="text-muted-foreground">加载订单…</p>

  const openDeliverForm = (task: Task) => {
    setDeliverTask(task)
    if (task.status === 'revision') {
      setNote('已按商家返修要求修改并重新提交，请验收。')
    }
    setTimeout(() => deliverFormRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
  }

  const startWork = async (taskId: string) => {
    setBusy(true)
    try {
      await demoApi.startTask(taskId)
      await refetch()
      alert('已开始制作，完成后请提交交付物')
    } catch (e) {
      alert(e instanceof Error ? e.message : '操作失败')
    } finally {
      setBusy(false)
    }
  }

  const submitDelivery = async () => {
    if (!deliverTask) return
    if (!link.trim() && !note.trim()) {
      alert('请填写链接或交付说明')
      return
    }
    setBusy(true)
    try {
      trackEvent('deliverable_submit', { task_id: deliverTask.id })
      await demoApi.submitDeliverable(deliverTask.id, {
        links: link.trim() ? [link.trim()] : [],
        note,
      })
      await refetch()
      const wasRevision = deliverTask.status === 'revision'
      setDeliverTask(null)
      alert(
        wasRevision
          ? '返修版交付物已提交，任务已回到「待验收」，请等待商家验收'
          : '交付物已提交，等待商家验收',
      )
    } catch (e) {
      alert(e instanceof Error ? e.message : '提交失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">我的订单</h1>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>项目</TableHead>
                <TableHead>任务</TableHead>
                <TableHead>截止</TableHead>
                <TableHead>预算</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {myOrders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    暂无进行中的订单，请先在
                    <Link to="/provider/marketplace" className="mx-1 text-primary">
                      任务大厅
                    </Link>
                    接单
                  </TableCell>
                </TableRow>
              ) : (
                myOrders.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell>{t.brandName}</TableCell>
                    <TableCell className="font-medium">{t.title}</TableCell>
                    <TableCell>{formatDate(t.dueDate)}</TableCell>
                    <TableCell>{formatCurrency(t.budget)}</TableCell>
                    <TableCell>
                      <StatusBadge status={t.status} role="provider" />
                    </TableCell>
                    <TableCell className="space-x-1">
                      <ProviderOrderActionButtons
                        task={t}
                        busy={busy}
                        onStart={startWork}
                        onDeliver={openDeliverForm}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {deliverTask && (
        <Card ref={deliverFormRef}>
          <CardHeader>
            <CardTitle className="text-base">
              {deliverTask.status === 'revision' ? '提交返修交付物' : '提交交付物'} ·{' '}
              {deliverTask.title}
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              {deliverTask.status === 'revision'
                ? '提交后任务变为「待验收」，商家将重新验收'
                : '提交后商家可在验收页通过'}
            </p>
          </CardHeader>
          {deliverTask.status === 'revision' && deliverTask.revisionReason && (
            <CardContent className="pt-0">
              <RevisionBanner reason={deliverTask.revisionReason} role="provider" />
            </CardContent>
          )}
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>发布链接</Label>
              <Input value={link} onChange={(e) => setLink(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>交付说明 *</Label>
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
            <div className="flex gap-2">
              <Button type="button" disabled={busy} onClick={() => void submitDelivery()}>
                确认提交
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => setDeliverTask(null)}
              >
                取消
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <p className="text-xs text-muted-foreground">
        演示：u2 接单后点「开始制作」→「提交交付物」；商家 u1 在任务验收页通过。
        <Link to="/provider/marketplace" className="ml-1 text-primary">
          返回任务大厅
        </Link>
      </p>
    </div>
  )
}
