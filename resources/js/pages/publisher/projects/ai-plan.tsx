import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatCurrency } from '@/lib/utils'
import { trackEvent } from '@/lib/analytics'
import { useMvpData } from '@/contexts/mvp-data-context'
import { useMockDb } from '@/contexts/mock-db-context'
import { AiPlanRefineDialog } from '@/components/publisher/ai-plan-refine-dialog'
import {
  AiPlanTaskEditDialog,
  type AiPlanTaskDraft,
} from '@/components/publisher/ai-plan-task-edit-dialog'
import { demoApi } from '@/api/demo-actions'
import { api } from '@/api/client'
import type { AiPlanDraft, AiPlanRefineProposal } from '@/types'

export default function PublisherAiPlanPage() {
  const navigate = useNavigate()
  const { projectId = 'p1' } = useParams()
  const [search] = useSearchParams()
  const analysisId = search.get('analysisId') ?? 'ga-demo'
  const { getProject, refetch } = useMockDb()
  const project = getProject(projectId)
  const { getGeoAnalysis, latestSuccessAnalysisForBrand } = useMvpData()
  const analysis =
    getGeoAnalysis(analysisId) ??
    (project ? latestSuccessAnalysisForBrand(project.brandId) : undefined)
  const [plan, setPlan] = useState<AiPlanDraft | null>(null)
  const [loadingPlan, setLoadingPlan] = useState(true)
  const [planError, setPlanError] = useState<string | null>(null)
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [refineOpen, setRefineOpen] = useState(false)
  const [refineLoading, setRefineLoading] = useState(false)
  const [refineApplying, setRefineApplying] = useState(false)
  const [refineProposal, setRefineProposal] = useState<AiPlanRefineProposal | null>(null)

  useEffect(() => {
    if (!project || !analysis) {
      setLoadingPlan(false)
      return
    }
    if (analysis.status !== 'success' && analysis.status !== 'partial_success') {
      setLoadingPlan(false)
      setPlan(null)
      return
    }
    setLoadingPlan(true)
    setPlanError(null)
    api
      .get<AiPlanDraft>(`/ai-plans/${projectId}?analysisId=${analysis.id}`)
      .then((draft) => {
        setPlan(draft)
        setPlanError(null)
      })
      .catch((e) => {
        setPlan(null)
        setPlanError(e instanceof Error ? e.message : '生成投放计划失败')
      })
      .finally(() => setLoadingPlan(false))
  }, [project, analysis, projectId])

  if (loadingPlan && analysis && project) {
    return <p className="text-muted-foreground">正在根据 GEO 报告生成 AI 投放计划…</p>
  }

  if (!analysis || (analysis.status !== 'success' && analysis.status !== 'partial_success') || !plan) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <Link
          to={`/publisher/projects/${projectId}`}
          className="text-sm text-muted-foreground hover:text-primary"
        >
          ‹ 返回工作台
        </Link>
        <Card>
          <CardContent className="py-8 text-center text-sm">
            <p className="font-medium">
              {planError ?? '需要先有成功的 GEO 分析报告'}
            </p>
            <p className="mt-2 text-muted-foreground">
              AI 投放助手必须基于 GEO 分析结果生成计划，不能脱离分析直接生成任务。
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Button asChild>
                <Link to={`/publisher/geo-analysis?brandId=${project?.brandId ?? 'b1'}`}>
                  去发起 GEO 分析
                </Link>
              </Button>
              {analysis && (
                <Button variant="outline" asChild>
                  <Link to={`/publisher/geo-analysis/${analysis.id}`}>查看 GEO 报告</Link>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const applyPlan = async () => {
    trackEvent('ai_plan_apply', { project_id: projectId, analysis_id: analysis.id })
    const res = await demoApi.applyAiPlan(projectId, analysis.id)
    await refetch()
    alert(`已创建 ${res.count} 个任务草稿，请在工作台发布后进入任务大厅`)
    navigate(`/publisher/projects/${projectId}`)
  }

  const saveTaskDraft = async (index: number, updated: AiPlanTaskDraft) => {
    if (!plan) return
    const tasks = plan.tasks.map((t, i) => (i === index ? updated : t))
    const payload = tasks.map(({ date, type, title, budget, pricingMode, acceptHint }) => ({
      date,
      type,
      title,
      budget,
      pricingMode,
      acceptHint,
    }))
    const saved = await demoApi.updateAiPlanDraft(plan.id, payload)
    const total = saved.tasks.reduce((s, t) => s + t.budget, 0)
    setPlan({
      ...saved,
      summary: plan.summary.replace(/建议总预算 ¥[\d,]+/, `建议总预算 ¥${total.toLocaleString('zh-CN')}`),
      budgetAllocation: recalcBudgetAllocation(saved.tasks),
    })
  }

  const requestRefine = async () => {
    setRefineOpen(true)
    setRefineLoading(true)
    setRefineProposal(null)
    try {
      const proposal = await demoApi.refineAiPlan(plan.id)
      setRefineProposal(proposal)
      trackEvent('ai_plan_generate', {
        project_id: projectId,
        analysis_id: analysis.id,
        source: 'refine_proposal',
      })
    } catch (e) {
      setRefineOpen(false)
      alert(e instanceof Error ? e.message : '生成调整方案失败')
    } finally {
      setRefineLoading(false)
    }
  }

  const applyRefine = async () => {
    if (!refineProposal) return
    setRefineApplying(true)
    try {
      const payload = refineProposal.revisedTasks.map(
        ({ date, type, title, budget, pricingMode, acceptHint }) => ({
          date,
          type,
          title,
          budget,
          pricingMode,
          acceptHint,
        }),
      )
      const saved = await demoApi.updateAiPlanDraft(plan.id, payload, {
        summary: refineProposal.revisedSummary,
        reasoning: refineProposal.revisedReasoning,
      })
      setPlan({
        ...saved,
        budgetAllocation: recalcBudgetAllocation(saved.tasks),
      })
      setRefineOpen(false)
      setRefineProposal(null)
    } catch (e) {
      alert(e instanceof Error ? e.message : '应用调整失败')
    } finally {
      setRefineApplying(false)
    }
  }

  const editingTask = editingIndex !== null ? plan.tasks[editingIndex] ?? null : null

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link
        to={`/publisher/projects/${projectId}`}
        className="text-sm text-muted-foreground hover:text-primary"
      >
        ‹ 返回项目工作台
      </Link>
      <h1 className="text-2xl font-bold">AI 生成投放计划：{project?.name}</h1>
      <p className="text-sm text-muted-foreground">
        基于 GEO 分析
        <Link
          to={`/publisher/geo-analysis/${analysis.id}`}
          className="ml-1 text-primary hover:underline"
        >
          {analysis.brandName}
        </Link>
        （提及率 {analysis.mentionRate}%）
      </p>

      <Card>
        <CardHeader>
          <CardTitle>计划摘要</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>{plan.summary}</p>
          <div className="flex flex-wrap gap-2">
            {plan.budgetAllocation.map((b) => (
              <Badge key={b.label} variant="secondary">
                {b.label} {formatCurrency(b.amount)}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>可编辑任务草稿</CardTitle>
          <p className="text-sm text-muted-foreground">确认前不会自动发布或扣费</p>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>日期</TableHead>
                <TableHead>类型</TableHead>
                <TableHead>标题</TableHead>
                <TableHead>预算</TableHead>
                <TableHead>定价</TableHead>
                <TableHead>接单范围</TableHead>
                <TableHead>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {plan.tasks.map((t, i) => (
                <TableRow key={i}>
                  <TableCell>{t.date}</TableCell>
                  <TableCell>{t.typeLabel}</TableCell>
                  <TableCell className="font-medium">{t.title}</TableCell>
                  <TableCell>{formatCurrency(t.budget)}</TableCell>
                  <TableCell>{t.pricingMode === 'fixed' ? '一口价' : '报价型'}</TableCell>
                  <TableCell>{t.acceptHint}</TableCell>
                  <TableCell>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setEditingIndex(i)}
                    >
                      编辑
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <AiPlanTaskEditDialog
        task={editingTask}
        open={editingIndex !== null}
        onOpenChange={(open) => {
          if (!open) setEditingIndex(null)
        }}
        onSave={async (updated) => {
          if (editingIndex === null) return
          await saveTaskDraft(editingIndex, updated)
          setEditingIndex(null)
        }}
      />

      <AiPlanRefineDialog
        proposal={refineProposal}
        open={refineOpen}
        loading={refineLoading}
        applying={refineApplying}
        onOpenChange={(open) => {
          setRefineOpen(open)
          if (!open) {
            setRefineProposal(null)
            setRefineLoading(false)
          }
        }}
        onApply={applyRefine}
      />

      <Card>
        <CardHeader>
          <CardTitle>AI 汇总报告</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div>
            <p className="font-medium">生成逻辑</p>
            <ul className="mt-1 list-inside list-disc text-muted-foreground">
              {plan.reasoning.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-medium">风险提示</p>
            <ul className="mt-1 list-inside list-disc text-amber-700">
              {plan.riskTips.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          onClick={() => {
            trackEvent('ai_plan_generate', { project_id: projectId, analysis_id: analysis.id })
            void applyPlan()
          }}
        >
          确认并创建任务草稿
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={refineLoading}
          onClick={() => void requestRefine()}
        >
          {refineLoading ? '分析中…' : '继续让 AI 调整'}
        </Button>
        <Button variant="outline" asChild>
          <Link to={`/publisher/projects/${projectId}`}>手动修改</Link>
        </Button>
      </div>
    </div>
  )
}

function recalcBudgetAllocation(
  tasks: AiPlanDraft['tasks'],
): AiPlanDraft['budgetAllocation'] {
  const byType = (types: string[]) =>
    tasks.filter((t) => types.includes(t.type)).reduce((s, t) => s + t.budget, 0)
  return [
    { label: '文章/软广', amount: byType(['soft_ad', 'free_article', 'paid_article']) },
    { label: '问答', amount: byType(['qa']) },
    { label: '视频/其他', amount: byType(['video', 'hard_ad', 'faq']) },
  ].filter((b) => b.amount > 0)
}
