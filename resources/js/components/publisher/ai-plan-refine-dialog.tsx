import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { AiPlanRefineChangeCategory, AiPlanRefineProposal } from '@/types'

const CATEGORY_LABEL: Record<AiPlanRefineChangeCategory, string> = {
  budget: '预算',
  schedule: '排期',
  content: '内容',
  channel: '渠道',
  summary: '摘要',
}

export function AiPlanRefineDialog({
  proposal,
  open,
  loading,
  applying,
  onOpenChange,
  onApply,
}: {
  proposal: AiPlanRefineProposal | null
  open: boolean
  loading?: boolean
  applying?: boolean
  onOpenChange: (open: boolean) => void
  onApply: () => void | Promise<void>
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{loading ? 'AI 正在分析计划…' : proposal?.headline ?? 'AI 调整方案'}</DialogTitle>
          <DialogDescription>
            {loading
              ? '结合 GEO 报告提及率、内容缺口与项目预算生成修改建议，请稍候。'
              : proposal?.summary}
          </DialogDescription>
        </DialogHeader>

        {loading && (
          <p className="py-8 text-center text-sm text-muted-foreground">生成调整建议中…</p>
        )}

        {!loading && proposal && (
          <div className="space-y-4">
            <div className="rounded-lg border bg-muted/40 p-3 text-sm">
              <p className="font-medium">调整依据</p>
              <ul className="mt-2 list-inside list-disc text-muted-foreground">
                {proposal.rationale.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <p className="text-sm font-medium">建议修改项</p>
              {proposal.changes.map((c) => (
                <div key={c.id} className="rounded-lg border p-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{CATEGORY_LABEL[c.category]}</Badge>
                    <span className="font-medium">{c.title}</span>
                    {c.taskIndex !== undefined && c.category !== 'summary' && (
                      <span className="text-xs text-muted-foreground">
                        任务 #{c.taskIndex + 1}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-muted-foreground">{c.description}</p>
                  {(c.before || c.after) && (
                    <div className="mt-2 grid gap-1 rounded-md bg-background/80 p-2 font-mono text-xs">
                      {c.before && (
                        <p>
                          <span className="text-muted-foreground">原：</span>
                          <span className="line-through">{c.before}</span>
                        </p>
                      )}
                      <p>
                        <span className="text-muted-foreground">改：</span>
                        <span className="text-primary">{c.after}</span>
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={applying}>
            暂不采纳
          </Button>
          <Button
            type="button"
            disabled={loading || !proposal || applying}
            onClick={() => void onApply()}
          >
            {applying ? '应用中…' : '采纳并更新计划'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
