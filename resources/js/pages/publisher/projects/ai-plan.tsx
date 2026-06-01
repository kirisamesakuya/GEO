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
import { demoApi } from '@/api/demo-actions'
import { api } from '@/api/client'
import type { AiPlanDraft } from '@/types'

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

  useEffect(() => {
    if (!project || !analysis) return
    api
      .get<AiPlanDraft>(`/ai-plans/${projectId}?analysisId=${analysis.id}`)
      .then(setPlan)
      .catch(() => setPlan(null))
  }, [project, analysis, projectId])

  if (!plan && analysis) {
    return <p className="text-muted-foreground">加载 AI 计划…</p>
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
            <p className="font-medium">需要先有成功的 GEO 分析报告</p>
            <p className="mt-2 text-muted-foreground">
              AI 投放助手必须基于 GEO 分析结果生成计划，不能脱离分析直接生成任务。
            </p>
            <Button className="mt-4" asChild>
              <Link to={`/publisher/geo-analysis?brandId=${project?.brandId ?? 'b1'}`}>
                去发起 GEO 分析
              </Link>
            </Button>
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
                    <Button size="sm" variant="outline">
                      编辑
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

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
          onClick={() => alert('演示环境：请在工作台手动调整草稿任务')}
        >
          继续让 AI 调整
        </Button>
        <Button variant="outline" asChild>
          <Link to={`/publisher/projects/${projectId}`}>手动修改</Link>
        </Button>
      </div>
    </div>
  )
}
