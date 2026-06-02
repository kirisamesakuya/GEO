import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ApiError } from '@/api/client'
import { useMockDb } from '@/contexts/mock-db-context'
import { demoApi } from '@/api/demo-actions'
import { formatCurrency } from '@/lib/utils'
import { trackEvent } from '@/lib/analytics'

export default function PlatformDisputesPage() {
  const { tasks, loading, refetch } = useMockDb()
  const disputes = tasks.filter((t) => t.status === 'dispute')
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)

  if (loading) return <p className="text-muted-foreground">加载争议…</p>

  const resolve = async (
    taskId: string,
    resolution: 'completed' | 'revision' | 'cancelled',
  ) => {
    const trimmed = reason.trim()
    if (!trimmed) {
      setError('请先填写裁定说明，再提交裁定')
      return
    }
    const actionLabel =
      resolution === 'completed' ? '裁定通过并完成' : resolution === 'revision' ? '裁定返修' : '取消订单'
    if (!confirm(`${actionLabel}后会立即改变订单状态，确认继续？`)) return
    try {
      await demoApi.resolveDispute(taskId, { resolution, reason: trimmed })
      trackEvent('admin_dispute_resolve', { task_id: taskId, resolution })
      setError(null)
      setReason('')
      await refetch()
      alert('裁定已生效')
    } catch (e) {
      setError(e instanceof ApiError ? e.message : e instanceof Error ? e.message : '裁定失败')
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">争议处理</h1>
      <div className="space-y-1 text-sm">
        <div className="flex items-center gap-2">
          <Label htmlFor="resolve-reason">裁定说明 *</Label>
          <Input
            id="resolve-reason"
            className="max-w-md"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value)
              if (error) setError(null)
            }}
            placeholder="请填写事实依据、处理结论和后续要求"
          />
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
      {disputes.map((t) => {
        const latest = t.deliverables?.[t.deliverables.length - 1]
        return (
          <Card key={t.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">{t.title}</CardTitle>
                <Badge variant="danger">争议中</Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                {t.projectName} · {t.publisherName} vs {t.assigneeName ?? '—'} ·{' '}
                {formatCurrency(t.budget)}
              </p>
              {t.disputeReason && (
                <p className="text-sm text-amber-800">
                  争议说明：{t.disputeReason}
                </p>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              {latest ? (
                <div className="rounded-md border bg-muted/30 p-3 text-sm">
                  <p className="font-medium">最新交付物（v{latest.version}）</p>
                  <p className="mt-1 text-muted-foreground">{latest.note}</p>
                  {latest.links.length > 0 && (
                    <ul className="mt-2 list-inside list-disc text-xs">
                      {latest.links.map((link) => (
                        <li key={link}>
                          <a
                            href={link}
                            target="_blank"
                            rel="noreferrer"
                            className="text-primary hover:underline"
                          >
                            {link}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">暂无交付物记录</p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => void resolve(t.id, 'completed')}>
                  裁定通过（完成）
                </Button>
                <Button size="sm" variant="outline" onClick={() => void resolve(t.id, 'revision')}>
                  裁定返修
                </Button>
                <Button size="sm" variant="ghost" onClick={() => void resolve(t.id, 'cancelled')}>
                  取消订单
                </Button>
              </div>
            </CardContent>
          </Card>
        )
      })}
      {disputes.length === 0 && (
        <p className="text-muted-foreground">暂无争议订单（商家可在验收页发起平台介入）</p>
      )}
    </div>
  )
}
