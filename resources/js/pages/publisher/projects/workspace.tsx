import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { StatusBadge } from '@/components/geo/status-badge'
import { PublisherTaskActionButtons } from '@/components/geo/task-action-buttons'
import { RevisionBanner } from '@/components/geo/revision-banner'
import { formatCurrency, formatDate, formatProjectPeriod } from '@/lib/utils'
import { demoApi } from '@/api/demo-actions'
import { trackEvent } from '@/lib/analytics'
import { useMvpData } from '@/contexts/mvp-data-context'
import { useMockDb } from '@/contexts/mock-db-context'
import type { Task } from '@/types'

export default function PublisherWorkspacePage() {
  const { projectId = 'p1' } = useParams()
  const navigate = useNavigate()
  const { getProject, getTasksByProject, refetch, quotes } = useMockDb()
  const { latestSuccessAnalysisForBrand } = useMvpData()
  const project = getProject(projectId)
  const tasks = getTasksByProject(projectId)
  const latestGeo = project
    ? latestSuccessAnalysisForBrand(project.brandId)
    : undefined
  const [selected, setSelected] = useState<Task | undefined>(undefined)
  const [applyingPlan, setApplyingPlan] = useState(false)

  const gaps = latestGeo?.contentGaps ?? []
  const gapPreview = gaps.slice(0, 3)
  const todaySuggested =
    latestGeo?.recommendations?.length != null
      ? Math.min(latestGeo.recommendations.length, 3)
      : gapPreview.length > 0
        ? Math.min(2, gaps.length)
        : 0
  const canApplyPlan =
    latestGeo &&
    (latestGeo.status === 'success' || latestGeo.status === 'partial_success')

  useEffect(() => {
    if (!selected && tasks[0]) setSelected(tasks[0])
  }, [tasks, selected])

  const dates = useMemo(() => {
    const set = new Set(tasks.map((t) => t.scheduledDate))
    return ['all', ...Array.from(set).sort()]
  }, [tasks])

  const [activeDate, setActiveDate] = useState('all')
  const filtered =
    activeDate === 'all' ? tasks : tasks.filter((t) => t.scheduledDate === activeDate)

  if (!project) {
    return <p>项目不存在</p>
  }

  return (
    <div className="space-y-6">
      <Link to="/publisher/projects" className="text-sm text-muted-foreground hover:text-primary">
        ‹ 返回项目列表
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{project.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            投放周期 {formatProjectPeriod(project.startDate, project.endDate)} · 总预算{' '}
            <span className="font-semibold text-foreground">{formatCurrency(project.totalBudget)}</span>
            {' '}已冻结 <span className="font-semibold">{formatCurrency(project.frozenBudget)}</span>
            {' '}可用 <span className="font-semibold text-primary">{formatCurrency(project.availableBudget)}</span>
            <Badge variant={project.status === 'active' ? 'success' : 'secondary'} className="ml-2">
              {project.status === 'active' ? '进行中' : project.status === 'archived' ? '已归档' : project.status}
            </Badge>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link
              to={
                latestGeo
                  ? `/publisher/projects/${projectId}/ai-plan?analysisId=${latestGeo.id}`
                  : `/publisher/geo-analysis?brandId=${project.brandId}`
              }
            >
              AI 生成投放计划
            </Link>
          </Button>
          <Button asChild>
            <Link to={`/publisher/tasks/create?category=paid&projectId=${projectId}`}>
              新增付费投放任务
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link
              to={
                latestGeo
                  ? `/publisher/geo-analysis/${latestGeo.id}`
                  : '/publisher/geo-analysis'
              }
            >
              查看 GEO 报告
            </Link>
          </Button>
          {project.status === 'active' && (
            <Button
              type="button"
              variant="ghost"
              onClick={async () => {
                if (!confirm('归档后项目只读，确认归档？')) return
                try {
                  await demoApi.archiveProject(projectId)
                  await refetch()
                  navigate('/publisher/projects')
                } catch (e) {
                  alert(e instanceof Error ? e.message : '归档失败')
                }
              }}
            >
              归档项目
            </Button>
          )}
        </div>
      </div>

      <Card className="border-primary/20 bg-accent/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            AI 投放助手
            <Badge variant="info">
              {latestGeo ? '基于 GEO 分析报告' : '请先完成 GEO 分析'}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-6 lg:grid-cols-[1fr_auto]">
          <div>
            <p className="text-sm leading-relaxed">
              {latestGeo && gaps.length > 0 ? (
                <>
                  当前品牌 GEO 分析识别到 <strong>{gaps.length}</strong> 个内容缺口
                  {gapPreview.length > 0 && <>：{gapPreview.join('、')}</>}
                  {gaps.length > 3 && '…'}。
                  {todaySuggested > 0 && <> 建议优先处理 {todaySuggested} 项。</>}
                </>
              ) : latestGeo ? (
                '最新 GEO 分析已完成，可生成 AI 投放计划并采纳为任务草稿。'
              ) : (
                '完成 GEO 分析后，AI 将基于内容缺口与推荐项生成可采纳的投放计划。'
              )}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {canApplyPlan ? (
                <>
                  <Button
                    type="button"
                    size="sm"
                    disabled={applyingPlan}
                    onClick={async () => {
                      setApplyingPlan(true)
                      try {
                        trackEvent('ai_plan_apply', {
                          project_id: projectId,
                          analysis_id: latestGeo!.id,
                          source: 'workspace',
                        })
                        const res = await demoApi.applyAiPlan(projectId, latestGeo!.id)
                        await refetch()
                        alert(`已创建 ${res.count} 个任务草稿，请在工作台发布后进入任务大厅`)
                      } catch (e) {
                        alert(e instanceof Error ? e.message : '采纳失败，请先在 AI 计划页确认报告已成功')
                      } finally {
                        setApplyingPlan(false)
                      }
                    }}
                  >
                    {applyingPlan ? '生成中…' : '一键采纳 AI 建议'}
                  </Button>
                  <Button size="sm" variant="outline" asChild>
                    <Link
                      to={`/publisher/projects/${projectId}/ai-plan?analysisId=${latestGeo.id}`}
                    >
                      调整计划
                    </Link>
                  </Button>
                  <Button size="sm" variant="outline" asChild>
                    <Link to={`/publisher/geo-analysis/${latestGeo.id}`}>查看原因</Link>
                  </Button>
                </>
              ) : latestGeo ? (
                <Button size="sm" variant="outline" asChild>
                  <Link to={`/publisher/geo-analysis/${latestGeo.id}`}>查看 GEO 报告</Link>
                </Button>
              ) : (
                <Button size="sm" variant="outline" asChild>
                  <Link to={`/publisher/geo-analysis?brandId=${project.brandId}`}>去发起 GEO 分析</Link>
                </Button>
              )}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4 border-l pl-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-primary">{gaps.length}</p>
              <p className="text-xs text-muted-foreground">内容缺口</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-primary">{todaySuggested}</p>
              <p className="text-xs text-muted-foreground">优先建议</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-primary">
                {latestGeo?.mentionRate != null ? latestGeo.mentionRate : '—'}
              </p>
              <p className="text-xs text-muted-foreground">品牌提及率</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div>
          <Tabs value={activeDate} onValueChange={setActiveDate}>
            <TabsList>
              {dates.map((d) => (
                <TabsTrigger key={d} value={d}>
                  {d === 'all' ? '全部' : formatDate(d)}
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent value={activeDate} className="mt-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">任务列表</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>优先级</TableHead>
                        <TableHead>类型</TableHead>
                        <TableHead>任务标题</TableHead>
                        <TableHead>状态</TableHead>
                        <TableHead>预算</TableHead>
                        <TableHead>接单方/操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.map((task) => (
                        <TableRow
                          key={task.id}
                          className={selected?.id === task.id ? 'bg-accent/50' : 'cursor-pointer'}
                          onClick={() => setSelected(task)}
                        >
                          <TableCell>
                            <Badge variant={task.priority === 'P0' ? 'danger' : 'warning'}>
                              {task.priority}
                            </Badge>
                          </TableCell>
                          <TableCell>{task.typeLabel}</TableCell>
                          <TableCell className="font-medium">{task.title}</TableCell>
                          <TableCell>
                            <StatusBadge status={task.status} role="publisher" />
                          </TableCell>
                          <TableCell>{formatCurrency(task.budget)}</TableCell>
                          <TableCell>
                            {task.assigneeName ?? '—'}
                            {(task.status === 'submitted' || task.status === 'revision') && (
                              <Button size="sm" className="ml-2" asChild>
                                <Link to={`/publisher/tasks/${task.id}`}>
                                  {task.status === 'revision' ? '返修' : '验收'}
                                </Link>
                              </Button>
                            )}
                            {task.status === 'draft' && (
                              <Button
                                size="sm"
                                className="ml-2"
                                onClick={async (e) => {
                                  e.stopPropagation()
                                  trackEvent('task_publish', { task_id: task.id })
                                  await demoApi.publishTask(task.id)
                                  await refetch()
                                }}
                              >
                                发布
                              </Button>
                            )}
                            {task.status === 'open' && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="ml-2"
                                onClick={async (e) => {
                                  e.stopPropagation()
                                  trackEvent('task_withdraw', { task_id: task.id })
                                  await demoApi.withdrawTask(task.id)
                                  await refetch()
                                }}
                              >
                                撤回
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {selected && (
          <Card className="h-fit">
            <CardHeader>
              <CardTitle className="text-base">任务详情</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex items-center gap-2">
                <Badge variant="danger">{selected.priority}</Badge>
                <span className="font-semibold">{selected.title}</span>
              </div>
              <p>
                <StatusBadge status={selected.status} role="publisher" /> · 预算{' '}
                {formatCurrency(selected.budget)}
              </p>
              {selected.status === 'submitted' && !selected.assigneeName && (
                <p className="text-destructive text-xs">待验收任务必须有接单方</p>
              )}
              <div>
                <p className="font-medium">任务描述</p>
                <p className="mt-1 text-muted-foreground">{selected.description}</p>
              </div>
              {selected.revisionReason && (
                <RevisionBanner reason={selected.revisionReason} role="publisher" />
              )}
              {(selected.deliverables?.length ?? 0) > 0 && (
                <div>
                  <p className="font-medium">交付物</p>
                  <ul className="mt-1 space-y-1 text-muted-foreground">
                    {selected.deliverables!.map((d) => (
                      <li key={d.id} className="text-xs">
                        v{d.version} · {d.links[0] ?? d.note.slice(0, 40)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div>
                <p className="font-medium">验收标准</p>
                <ul className="mt-1 list-inside list-disc text-muted-foreground">
                  {selected.acceptanceCriteria.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
              {selected.status === 'quoted' && (
                <div className="space-y-2 rounded-md border p-3">
                  <p className="font-medium">待选报价</p>
                  {quotes
                    .filter((q) => q.taskId === selected.id && q.status === 'pending')
                    .map((q) => (
                      <div key={q.id} className="flex items-center justify-between gap-2 text-xs">
                        <span>
                          {q.providerName} · ¥{q.amount} · {q.deliveryDays}天
                        </span>
                        <Button
                          size="sm"
                          onClick={async () => {
                            await demoApi.acceptQuote(selected.id, q.id)
                            await refetch()
                          }}
                        >
                          选择
                        </Button>
                      </div>
                    ))}
                </div>
              )}
              <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-amber-800 text-xs">
                请在 {formatDate(selected.dueDate)} 前完成验收，逾期将自动提醒双方。
              </div>
              <PublisherTaskActionButtons
                task={selected}
                onPublish={async (taskId) => {
                  trackEvent('task_publish', { task_id: taskId })
                  await demoApi.publishTask(taskId)
                  await refetch()
                }}
                onWithdraw={async (taskId) => {
                  trackEvent('task_withdraw', { task_id: taskId })
                  await demoApi.withdrawTask(taskId)
                  await refetch()
                }}
                onDelete={async (taskId) => {
                  if (!confirm('确定删除该草稿任务？')) return
                  await demoApi.deleteTask(taskId)
                  await refetch()
                  setSelected(undefined)
                }}
              />
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
