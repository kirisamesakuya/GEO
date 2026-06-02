import { aiEnhancePlanDraft } from './ai-plan.js'
import { newId, query } from './db.js'
import { mapAiPlan } from './mappers.js'

type GeoRow = {
  id: string
  brand_id: string
  status: string
  brand_name?: string
  mention_rate?: number
  content_gaps?: string[]
  recommendations?: string[]
  platform_results?: Array<{ platform: string; mentioned: boolean }>
}

type ProjectRow = {
  id: string
  name: string
  brand_id: string
  available_budget?: number
  start_date?: string | Date
}

function pickTaskType(gap: string, index: number): string {
  if (/问答|知道/.test(gap)) return 'qa'
  if (/视频|口播/.test(gap)) return 'video'
  if (/FAQ|官网|页面/.test(gap)) return 'faq'
  if (/软广|测评|文章/.test(gap)) return 'soft_ad'
  const cycle = ['soft_ad', 'qa', 'video', 'faq'] as const
  return cycle[index % cycle.length]
}

function buildDraftTasks(
  brandName: string,
  gaps: string[],
  recommendations: string[],
  startDate: string,
) {
  const seeds =
    gaps.length > 0
      ? gaps.slice(0, 4)
      : recommendations.length > 0
        ? recommendations.slice(0, 3)
        : ['补充本地口碑内容', '问答平台覆盖', '官网可引用 FAQ']
  const budgets = [500, 300, 800, 200]
  const hints = ['医美媒体', '内容创作者', '视频团队', '官网运营']
  const pricingModes = ['fixed', 'quote', 'fixed', 'fixed'] as const

  return seeds.map((seed, i) => {
    const type = pickTaskType(seed, i)
    const day = new Date(startDate)
    day.setDate(day.getDate() + i)
    const date = day.toISOString().slice(0, 10)
    const title =
      type === 'qa'
        ? `${brandName}：${seed.replace(/^补充|新增/, '').slice(0, 20)}`
        : seed.length > 28
          ? seed.slice(0, 28)
          : `${brandName} · ${seed}`
    return {
      date,
      type,
      title,
      budget: budgets[i] ?? 400,
      pricingMode: pricingModes[i] ?? 'fixed',
      acceptHint: hints[i] ?? '内容创作者',
    }
  })
}

export async function ensureAiPlanDraft(projectId: string, geoAnalysisId: string) {
  const existing = await query(
    `SELECT * FROM ai_plan_drafts WHERE project_id = $1 AND geo_analysis_id = $2 LIMIT 1`,
    [projectId, geoAnalysisId],
  )
  if (existing.rows[0]) {
    return mapAiPlan(existing.rows[0])
  }

  const geoRes = await query(
    `SELECT g.*, b.name AS brand_name FROM geo_analyses g JOIN brands b ON b.id = g.brand_id WHERE g.id = $1`,
    [geoAnalysisId],
  )
  const geo = geoRes.rows[0] as GeoRow | undefined
  if (!geo) {
    throw new Error('GEO 分析不存在')
  }
  if (geo.status !== 'success' && geo.status !== 'partial_success') {
    throw new Error('分析尚未完成，无法生成投放计划')
  }

  const projRes = await query(`SELECT * FROM projects WHERE id = $1`, [projectId])
  const project = projRes.rows[0] as ProjectRow | undefined
  if (!project) {
    throw new Error('项目不存在')
  }
  if (project.brand_id !== geo.brand_id) {
    throw new Error('项目品牌与 GEO 分析品牌不一致')
  }

  const gaps = (geo.content_gaps ?? []) as string[]
  const recommendations = (geo.recommendations ?? []) as string[]
  const brandName = geo.brand_name ?? '品牌'
  const startDate =
    project.start_date instanceof Date
      ? project.start_date.toISOString().slice(0, 10)
      : String(project.start_date ?? new Date().toISOString().slice(0, 10))

  const mockTasks = buildDraftTasks(brandName, gaps, recommendations, startDate)
  const platformResults = (geo.platform_results ?? []) as Array<{
    platform: string
    mentioned: boolean
  }>
  const platformSummary = platformResults
    .map((p) => `${p.platform}:${p.mentioned ? '已提及' : '未提及'}`)
    .join('、')

  const aiPlan = await aiEnhancePlanDraft({
    brandName,
    projectName: project.name,
    mentionRate: geo.mention_rate ?? undefined,
    contentGaps: gaps,
    recommendations,
    platformSummary,
    startDate,
    existingTasks: mockTasks,
  })

  const draftTasks = aiPlan?.tasks?.length
    ? aiPlan.tasks.map((t) => ({
        date: t.date,
        type: t.type,
        title: t.title,
        budget: Number(t.budget) || 0,
        pricingMode: t.pricingMode === 'quote' ? 'quote' : 'fixed',
        acceptHint: t.acceptHint || '内容创作者',
      }))
    : mockTasks

  const totalBudget = draftTasks.reduce((s, t) => s + t.budget, 0)
  const unmentioned = platformResults.filter((p) => !p.mentioned).length

  const summary =
    aiPlan?.summary ??
    `基于 GEO 分析报告（提及率 ${geo.mention_rate ?? '—'}%），已为「${project.name}」生成 ${draftTasks.length} 项任务草稿，建议总预算 ¥${totalBudget.toLocaleString('zh-CN')}。`
  const reasoning = aiPlan?.reasoning ?? [
    gaps.length > 0
      ? `针对 ${gaps.length} 个内容缺口逐项安排任务类型与排期。`
      : '按行业默认策略生成软广、问答与视频组合。',
    unmentioned > 0
      ? `${unmentioned} 个 AI 平台尚未提及品牌，优先补强可引用内容与问答覆盖。`
      : '各平台已有提及，建议维持内容更新频率并强化转化入口。',
  ]
  const riskTips = aiPlan?.riskTips ?? [
    '医疗/口腔类内容避免疗效承诺，需符合广告合规要求。',
    '确认任务预算不超过项目可用预算后再发布。',
  ]
  const budgetAllocation =
    aiPlan?.budgetAllocation?.filter((b) => b.amount > 0) ??
    [
      {
        label: '文章/软广',
        amount: draftTasks.filter((t) => t.type === 'soft_ad').reduce((s, t) => s + t.budget, 0) || 500,
      },
      {
        label: '问答',
        amount: draftTasks.filter((t) => t.type === 'qa').reduce((s, t) => s + t.budget, 0) || 300,
      },
      {
        label: '视频/其他',
        amount: draftTasks.filter((t) => !['soft_ad', 'qa'].includes(t.type)).reduce((s, t) => s + t.budget, 0) || 800,
      },
    ].filter((b) => b.amount > 0)

  const planId = newId('ai')
  await query(
    `INSERT INTO ai_plan_drafts (id, project_id, geo_analysis_id, summary, reasoning, risk_tips,
      editable_items, next_actions, budget_allocation, draft_tasks)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [
      planId,
      projectId,
      geoAnalysisId,
      summary,
      JSON.stringify(reasoning),
      JSON.stringify(riskTips),
      JSON.stringify(['任务标题', '预算', '截止日期', '接单方筛选', '验收标准']),
      JSON.stringify(['确认并创建任务草稿', '继续让 AI 调整', '手动修改后发布']),
      JSON.stringify(budgetAllocation),
      JSON.stringify(draftTasks),
    ],
  )

  await query(
    `UPDATE geo_analyses SET project_id = $1 WHERE id = $2 AND (project_id IS NULL OR project_id = $1)`,
    [projectId, geoAnalysisId],
  )

  const inserted = await query(`SELECT * FROM ai_plan_drafts WHERE id = $1`, [planId])
  return mapAiPlan(inserted.rows[0])
}
