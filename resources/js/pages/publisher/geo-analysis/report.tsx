import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useMockDb } from '@/contexts/mock-db-context'
import { useMvpData } from '@/contexts/mvp-data-context'
import { trackEvent } from '@/lib/analytics'

export default function PublisherGeoReportPage() {
  const { analysisId = '' } = useParams()
  const { getGeoAnalysis, refreshGeoAnalysis, defaultPlatforms, premiumPlatforms } = useMvpData()
  const platformLabel = (id: string) =>
    [...defaultPlatforms, ...premiumPlatforms].find((p) => p.id === id)?.name ?? id
  const { refetch } = useMockDb()
  const analysis = getGeoAnalysis(analysisId)

  useEffect(() => {
    if (analysis?.status === 'running') {
      const t = window.setInterval(() => {
        void refreshGeoAnalysis(analysisId).then(() => refetch())
      }, 800)
      return () => clearInterval(t)
    }
  }, [analysis?.status, analysisId, refreshGeoAnalysis])

  if (!analysis) {
    return <p>分析记录不存在</p>
  }

  if (analysis.status === 'running') {
    return (
      <div className="space-y-4">
        <Link to="/publisher/geo-analysis" className="text-sm text-muted-foreground hover:text-primary">
          ‹ 返回
        </Link>
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-lg font-medium">GEO 分析进行中…</p>
            <p className="mt-2 text-sm text-muted-foreground">
              正在调用独立 GEO 分析服务（Mock），约 2 秒完成
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (analysis.status === 'failed') {
    return (
      <div className="space-y-4">
        <Link to="/publisher/geo-analysis" className="text-sm text-muted-foreground hover:text-primary">
          ‹ 返回
        </Link>
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle>分析失败</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-destructive">{analysis.errorMessage ?? '未知错误'}</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const goAiPlan = () => {
    if (analysis.projectId) {
      trackEvent('ai_plan_generate', {
        project_id: analysis.projectId,
        analysis_id: analysis.id,
      })
    }
  }

  return (
    <div className="space-y-6">
      <Link to="/publisher/geo-analysis" className="text-sm text-muted-foreground hover:text-primary">
        ‹ 返回分析列表
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">GEO 分析报告</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {analysis.brandName} · {new Date(analysis.completedAt ?? analysis.createdAt).toLocaleString('zh-CN')}
          </p>
        </div>
        {analysis.projectId && (
          <Button asChild>
            <Link
              to={`/publisher/projects/${analysis.projectId}/ai-plan?analysisId=${analysis.id}`}
              onClick={goAiPlan}
            >
              基于此报告生成 AI 投放计划
            </Link>
          </Button>
        )}
      </div>

      {analysis.targetPlatforms && analysis.targetPlatforms.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">本次分析平台</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {analysis.targetPlatforms.map((id) => (
              <Badge key={id} variant="secondary">
                {platformLabel(id)}
              </Badge>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">品牌提及率</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{analysis.mentionRate ?? '—'}%</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">排名摘要</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">{analysis.rankSummary}</CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">各 AI 平台</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {analysis.platformResults?.map((p) => (
            <Badge key={p.platform} variant={p.mentioned ? 'success' : 'secondary'}>
              {p.platform} {p.mentioned ? p.rank ?? '已提及' : '未提及'}
            </Badge>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">竞品对比</CardTitle>
        </CardHeader>
        <CardContent className="text-sm">{analysis.competitorSummary}</CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">引用来源</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-inside list-disc text-sm text-muted-foreground">
            {analysis.citationSources?.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">内容缺口</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-inside list-disc text-sm">
            {analysis.contentGaps?.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">投放建议</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-inside list-disc text-sm">
            {analysis.recommendations?.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
