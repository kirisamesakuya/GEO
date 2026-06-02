import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { formatCurrency, formatProjectPeriod } from '@/lib/utils'
import { trackEvent } from '@/lib/analytics'
import { useMockDb } from '@/contexts/mock-db-context'
import type { GeoAnalysis } from '@/types'

export function GenerateAiPlanDialog({
  analysis,
  open,
  onOpenChange,
  defaultProjectId,
}: {
  analysis: GeoAnalysis
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultProjectId?: string
}) {
  const navigate = useNavigate()
  const { projects } = useMockDb()
  const candidates = useMemo(
    () =>
      projects.filter(
        (p) => p.brandId === analysis.brandId && p.status !== 'archived',
      ),
    [projects, analysis.brandId],
  )
  const [projectId, setProjectId] = useState(defaultProjectId ?? '')

  useEffect(() => {
    if (!open) return
    const preferred =
      defaultProjectId && candidates.some((p) => p.id === defaultProjectId)
        ? defaultProjectId
        : analysis.projectId && candidates.some((p) => p.id === analysis.projectId)
          ? analysis.projectId
          : candidates[0]?.id ?? ''
    setProjectId(preferred)
  }, [open, defaultProjectId, analysis.projectId, candidates])

  const selected = candidates.find((p) => p.id === projectId)

  const goPlan = () => {
    if (!projectId) return
    trackEvent('ai_plan_generate', {
      project_id: projectId,
      analysis_id: analysis.id,
      source: 'geo_report',
    })
    onOpenChange(false)
    navigate(`/publisher/projects/${projectId}/ai-plan?analysisId=${analysis.id}`)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>选择投放项目</DialogTitle>
          <DialogDescription>
            AI 投放计划将基于本报告（{analysis.brandName}，提及率 {analysis.mentionRate ?? '—'}%）
            生成可编辑任务草稿，需关联到同一品牌下的项目。
          </DialogDescription>
        </DialogHeader>
        {candidates.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            该品牌下暂无进行中的项目，请先创建项目后再生成计划。
          </p>
        ) : (
          <div className="space-y-2">
            <p className="text-sm font-medium">关联项目</p>
            <Select value={projectId} onValueChange={setProjectId}>
              <SelectTrigger>
                <SelectValue placeholder="选择项目" />
              </SelectTrigger>
              <SelectContent>
                {candidates.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}（可用 {formatCurrency(p.availableBudget)}）
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selected && (
              <p className="text-xs text-muted-foreground">
                周期 {formatProjectPeriod(selected.startDate, selected.endDate)} · 总预算{' '}
                {formatCurrency(selected.totalBudget)}
              </p>
            )}
          </div>
        )}
        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          {candidates.length === 0 ? (
            <Button type="button" asChild>
              <Link to={`/publisher/projects/create?brandId=${analysis.brandId}`}>创建项目</Link>
            </Button>
          ) : (
            <Button type="button" disabled={!projectId} onClick={goPlan}>
              生成投放计划
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
