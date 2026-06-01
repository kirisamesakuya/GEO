import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { StatusBadge } from '@/components/geo/status-badge'
import { formatCurrency } from '@/lib/utils'
import { publisherActions } from '@/lib/task-status'
import { trackEvent } from '@/lib/analytics'
import { demoApi } from '@/api/demo-actions'
import { useMockDb } from '@/contexts/mock-db-context'

export default function PublisherTaskShowPage() {
  const { taskId = 't1' } = useParams()
  const navigate = useNavigate()
  const { getTask, loading, refetch } = useMockDb()
  const task = getTask(taskId)
  const [revisionReason, setRevisionReason] = useState('')
  const [disputeNote, setDisputeNote] = useState('')
  const [showRevision, setShowRevision] = useState(false)
  const [showDispute, setShowDispute] = useState(false)
  const [busy, setBusy] = useState(false)

  if (loading) return <p className="text-muted-foreground">加载任务…</p>
  if (!task) return <p>任务不存在</p>

  const deliverables = task.deliverables ?? []
  const canAccept = task.status === 'submitted' && deliverables.length > 0

  const run = async (fn: () => Promise<unknown>, msg: string) => {
    setBusy(true)
    try {
      await fn()
      await refetch()
      alert(msg)
      navigate(`/publisher/projects/${task.projectId}`)
    } catch (e) {
      alert(e instanceof Error ? e.message : '操作失败')
    } finally {
      setBusy(false)
    }
  }

  const accept = () => {
    void run(async () => {
      trackEvent('task_accept', { task_id: task.id, project_id: task.projectId })
      await demoApi.acceptDelivery(task.id)
    }, '验收通过，任务已完成')
  }

  const revision = () => {
    if (!revisionReason.trim()) {
      alert('返回修改必须填写原因')
      return
    }
    void run(async () => {
      trackEvent('task_revision', { task_id: task.id, reason: revisionReason })
      await demoApi.requestRevision(task.id, revisionReason)
      setShowRevision(false)
    }, '已通知接单方返修')
  }

  const dispute = () => {
    if (!disputeNote.trim()) {
      alert('平台介入必须填写争议说明')
      return
    }
    void run(async () => {
      trackEvent('dispute_create', { task_id: task.id, note: disputeNote })
      await demoApi.createDispute(task.id, disputeNote)
      setShowDispute(false)
    }, '已提交平台介入')
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        to={`/publisher/projects/${task.projectId}`}
        className="text-sm text-muted-foreground hover:text-primary"
      >
        ‹ 返回项目工作台
      </Link>
      <h1 className="text-2xl font-bold">任务验收</h1>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>{task.title}</CardTitle>
            <StatusBadge status={task.status} role="publisher" />
          </div>
          <p className="text-sm text-muted-foreground">
            {task.typeLabel} · {formatCurrency(task.budget)} · 接单方：
            {task.assigneeName ?? '未分配'}
          </p>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div>
            <p className="font-medium">交付物历史</p>
            {deliverables.length === 0 ? (
              <p className="mt-1 text-muted-foreground">暂无交付物</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {deliverables.map((d) => (
                  <li key={d.id} className="rounded-md border bg-muted/30 p-3">
                    <p className="text-xs text-muted-foreground">
                      版本 {d.version} · {new Date(d.submittedAt).toLocaleString('zh-CN')}
                    </p>
                    {d.links.map((link) => (
                      <p key={link} className="break-all">
                        链接：{link}
                      </p>
                    ))}
                    <p className="mt-1">{d.note}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <p className="font-medium">验收标准</p>
            <ul className="mt-1 list-inside list-disc text-muted-foreground">
              {task.acceptanceCriteria.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>

          {showRevision && (
            <div className="space-y-2 rounded-md border p-3">
              <Label htmlFor="rev">返修原因 *</Label>
              <Textarea
                id="rev"
                value={revisionReason}
                onChange={(e) => setRevisionReason(e.target.value)}
              />
              <Button type="button" size="sm" disabled={busy} onClick={() => revision()}>
                提交返修
              </Button>
            </div>
          )}

          {showDispute && (
            <div className="space-y-2 rounded-md border p-3">
              <Label htmlFor="disp">争议说明 *</Label>
              <Textarea
                id="disp"
                value={disputeNote}
                onChange={(e) => setDisputeNote(e.target.value)}
              />
              <Button
                type="button"
                size="sm"
                variant="destructive"
                disabled={busy}
                onClick={() => dispute()}
              >
                提交平台介入
              </Button>
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-2">
            {publisherActions(task.status, task.pricingMode).includes('验收通过') && (
              <Button type="button" disabled={!canAccept || busy} onClick={() => accept()}>
                验收通过
              </Button>
            )}
            {publisherActions(task.status, task.pricingMode).includes('返回修改') && (
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => setShowRevision(true)}
              >
                返回修改
              </Button>
            )}
            {publisherActions(task.status, task.pricingMode).includes('平台介入') && (
              <Button
                type="button"
                variant="ghost"
                disabled={busy}
                onClick={() => setShowDispute(true)}
              >
                平台介入
              </Button>
            )}
          </div>
          {task.status === 'submitted' && deliverables.length === 0 && (
            <p className="text-xs text-amber-700">待验收任务需至少一种交付物（链接/截图/文件）</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
