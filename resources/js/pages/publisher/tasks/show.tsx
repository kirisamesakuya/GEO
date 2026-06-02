import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { StatusBadge } from '@/components/geo/status-badge'
import { RevisionBanner } from '@/components/geo/revision-banner'
import { formatCurrency, formatDateTime } from '@/lib/utils'
import { cn } from '@/lib/utils'
import { publisherActions } from '@/lib/task-status'
import { REVISION_REASON_PRESETS } from '@/lib/revision-presets'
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

  useEffect(() => {
    if (task?.type === 'free_article') {
      navigate(`/publisher/free-articles/${task.id}`, { replace: true })
    }
  }, [task, navigate])

  if (loading) return <p className="text-muted-foreground">加载任务…</p>
  if (!task) return <p>任务不存在</p>
  if (task.type === 'free_article') return <p className="text-muted-foreground">跳转免费文章任务…</p>

  const deliverables = task.deliverables ?? []
  const canAccept = task.status === 'submitted' && deliverables.length > 0
  const awaitingResubmit = task.status === 'revision'
  const actions = publisherActions(task.status, task.pricingMode)

  const run = async (
    fn: () => Promise<unknown>,
    msg: string,
    options?: { leavePage?: boolean },
  ) => {
    setBusy(true)
    try {
      await fn()
      await refetch()
      alert(msg)
      if (options?.leavePage !== false) {
        navigate('/publisher/tasks')
      }
    } catch (e) {
      alert(e instanceof Error ? e.message : '操作失败')
    } finally {
      setBusy(false)
    }
  }

  const accept = () => {
    void run(async () => {
      trackEvent('task_accept', { task_id: task.id, brand_id: task.brandId })
      await demoApi.acceptDelivery(task.id)
    }, '验收通过，任务已完成')
  }

  const revision = () => {
    if (!revisionReason.trim()) {
      alert('返回修改必须填写原因')
      return
    }
    void run(
      async () => {
        trackEvent('task_revision', { task_id: task.id, reason: revisionReason })
        await demoApi.requestRevision(task.id, revisionReason)
        setShowRevision(false)
      },
      '已通知接单方返修，请等待对方重新提交交付物',
      { leavePage: false },
    )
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
      <Link to="/publisher/tasks" className="text-sm text-muted-foreground hover:text-primary">
        ‹ 返回任务列表
      </Link>
      <h1 className="text-2xl font-bold">任务验收</h1>

      {awaitingResubmit && task.revisionReason && (
        <RevisionBanner reason={task.revisionReason} role="publisher" />
      )}

      {task.status === 'submitted' && task.revisionReason && (
        <p className="rounded-md border border-primary/30 bg-accent/40 px-3 py-2 text-sm">
          接单方已按返修要求重新提交，请核对最新交付物后验收。
        </p>
      )}

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>{task.title}</CardTitle>
            <StatusBadge status={task.status} role="publisher" />
          </div>
          <p className="text-sm text-muted-foreground">
            {task.typeLabel} · {formatCurrency(task.budget)} · 接单方：
            {task.assigneeName ?? '未分配'}
          </p>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          {awaitingResubmit && (
            <p className="text-muted-foreground">
              当前处于返修中，接单方修改并提交后状态将变为「待验收」，您将收到新的交付版本。
            </p>
          )}

          <div>
            <p className="font-medium">交付物历史</p>
            {deliverables.length === 0 ? (
              <p className="mt-1 text-muted-foreground">暂无交付物</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {deliverables.map((d, i) => (
                  <li
                    key={d.id}
                    className={cn(
                      'rounded-md border p-3',
                      i === deliverables.length - 1 && task.status === 'submitted'
                        ? 'border-primary/40 bg-primary/5'
                        : 'bg-muted/30',
                    )}
                  >
                    <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>
                        版本 {d.version} · {formatDateTime(d.submittedAt)}
                      </span>
                      {i === deliverables.length - 1 && (
                        <Badge variant="secondary" className="text-[10px]">
                          最新
                        </Badge>
                      )}
                    </p>
                    {d.links.map((link) => (
                      <p key={link} className="break-all">
                        <a
                          href={link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline"
                        >
                          {link}
                        </a>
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

          {showRevision && task.status === 'submitted' && (
            <div className="space-y-3 rounded-md border p-3">
              <Label htmlFor="rev">返修原因 *</Label>
              <p className="text-xs text-muted-foreground">可点选常见原因，也可自行补充</p>
              <div className="flex flex-wrap gap-2">
                {REVISION_REASON_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className="rounded-full border px-2.5 py-1 text-xs hover:border-primary hover:bg-accent"
                    onClick={() =>
                      setRevisionReason((r) => (r ? `${r}；${preset}` : preset))
                    }
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <Textarea
                id="rev"
                value={revisionReason}
                onChange={(e) => setRevisionReason(e.target.value)}
                placeholder="请具体说明需修改的内容，便于接单方返修"
                rows={3}
              />
              <div className="flex gap-2">
                <Button type="button" size="sm" disabled={busy} onClick={() => revision()}>
                  提交返修
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowRevision(false)}
                >
                  取消
                </Button>
              </div>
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

          {!awaitingResubmit && (
            <div className="flex flex-wrap gap-2 border-t pt-4">
              {actions.includes('验收通过') && (
                <Button type="button" disabled={!canAccept || busy} onClick={() => accept()}>
                  验收通过
                </Button>
              )}
              {actions.includes('返回修改') && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy || showRevision}
                  onClick={() => setShowRevision(true)}
                >
                  要求返修
                </Button>
              )}
              {actions.includes('平台介入') && (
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
          )}

          {task.status === 'submitted' && deliverables.length === 0 && (
            <p className="text-xs text-amber-700">待验收任务需至少一种交付物（链接/说明）</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
