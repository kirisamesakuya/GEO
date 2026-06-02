import { aiEnhanceRefineProposal } from './ai-plan.js'
import { query } from './db.js'
import { taskTypeLabel } from './mappers.js'

type DraftTask = {
  date: string
  type: string
  title: string
  budget: number
  pricingMode: string
  acceptHint: string
}

export type RefineChange = {
  id: string
  taskIndex?: number
  category: 'budget' | 'schedule' | 'content' | 'channel' | 'summary'
  title: string
  description: string
  before?: string
  after: string
}

export type RefineProposal = {
  planId: string
  headline: string
  summary: string
  rationale: string[]
  changes: RefineChange[]
  revisedTasks: DraftTask[]
  revisedSummary: string
  revisedReasoning: string[]
}

function cloneTasks(tasks: DraftTask[]): DraftTask[] {
  return tasks.map((t) => ({ ...t }))
}

function formatTaskLine(t: DraftTask): string {
  return `${t.date} · ${taskTypeLabel(t.type)} · ${t.title} · ¥${t.budget}`
}

export async function buildAiPlanRefineProposal(planId: string): Promise<RefineProposal> {
  const planRes = await query(`SELECT * FROM ai_plan_drafts WHERE id = $1`, [planId])
  const plan = planRes.rows[0]
  if (!plan) {
    throw new Error('计划不存在')
  }

  const geoRes = await query(
    `SELECT g.*, b.name AS brand_name FROM geo_analyses g JOIN brands b ON b.id = g.brand_id WHERE g.id = $1`,
    [plan.geo_analysis_id],
  )
  const geo = geoRes.rows[0]
  if (!geo) {
    throw new Error('关联 GEO 分析不存在')
  }

  const projRes = await query(`SELECT * FROM projects WHERE id = $1`, [plan.project_id])
  const project = projRes.rows[0]
  const available = Number(project?.available_budget ?? 99999)

  const tasks = cloneTasks((plan.draft_tasks ?? []) as DraftTask[])
  const gaps = (geo.content_gaps ?? []) as string[]
  const recommendations = (geo.recommendations ?? []) as string[]
  const mentionRate = Number(geo.mention_rate ?? 0)

  const aiProposal = await aiEnhanceRefineProposal({
    brandName: String(geo.brand_name ?? '品牌'),
    mentionRate,
    contentGaps: gaps,
    recommendations,
    projectAvailable: available,
    currentTasks: tasks,
    currentSummary: String(plan.summary ?? ''),
  })
  if (aiProposal?.revisedTasks?.length && aiProposal.changes?.length) {
    return {
      planId,
      headline: aiProposal.headline || `AI 调整方案（${aiProposal.changes.length} 项）`,
      summary: aiProposal.summary,
      rationale: aiProposal.rationale,
      changes: aiProposal.changes as RefineChange[],
      revisedTasks: aiProposal.revisedTasks,
      revisedSummary: aiProposal.revisedSummary,
      revisedReasoning: aiProposal.revisedReasoning,
    }
  }

  const platformResults = (geo.platform_results ?? []) as Array<{
    platform: string
    mentioned: boolean
  }>
  const unmentioned = platformResults.filter((p) => !p.mentioned).map((p) => p.platform)

  const changes: RefineChange[] = []
  let changeSeq = 0
  const nextId = () => `chg-${++changeSeq}`

  const rationale: string[] = []

  if (mentionRate < 55) {
    rationale.push(`品牌提及率 ${mentionRate}% 偏低，建议加大问答与可引用内容投入。`)
    const qaIdx = tasks.findIndex((t) => t.type === 'qa')
    if (qaIdx >= 0) {
      const before = tasks[qaIdx].budget
      const after = Math.min(Math.round(before * 1.25), 600)
      if (after !== before) {
        changes.push({
          id: nextId(),
          taskIndex: qaIdx,
          category: 'budget',
          title: '提高问答任务预算',
          description: '提升问答类内容产出质量，改善 AI 平台引用概率',
          before: `¥${before}`,
          after: `¥${after}`,
        })
        tasks[qaIdx].budget = after
        if (tasks[qaIdx].pricingMode === 'fixed' && mentionRate < 45) {
          changes.push({
            id: nextId(),
            taskIndex: qaIdx,
            category: 'channel',
            title: '问答改为报价型',
            description: '便于筛选高权重账号，提高收录稳定性',
            before: '一口价',
            after: '报价型',
          })
          tasks[qaIdx].pricingMode = 'quote'
        }
      }
    }
  } else {
    rationale.push(`提及率 ${mentionRate}% 尚可，重点优化排期与内容标题匹配度。`)
  }

  if (unmentioned.length > 0) {
    rationale.push(`仍有 ${unmentioned.length} 个平台未提及品牌（${unmentioned.join('、')}），建议强化标题关键词。`)
    const softIdx = tasks.findIndex((t) => t.type === 'soft_ad' || t.type === 'paid_article')
    if (softIdx >= 0 && !tasks[softIdx].title.includes(unmentioned[0])) {
      const before = tasks[softIdx].title
      const platformHint = unmentioned[0]
      const after =
        before.length > 24 ? `${before.slice(0, 18)}·${platformHint}可见` : `${before}（覆盖${platformHint}）`
      changes.push({
        id: nextId(),
        taskIndex: softIdx,
        category: 'content',
        title: '优化软文标题关键词',
        description: `针对未提及平台「${platformHint}」补充长尾词，提升探测命中率`,
        before,
        after,
      })
      tasks[softIdx].title = after
    }
  }

  const gapNeedFaq = gaps.some((g) => /FAQ|官网|页面/.test(g))
  const hasFaq = tasks.some((t) => t.type === 'faq')
  if (gapNeedFaq && !hasFaq) {
    const lastDate = tasks.length > 0 ? tasks[tasks.length - 1].date : new Date().toISOString().slice(0, 10)
    const d = new Date(lastDate)
    d.setDate(d.getDate() + 1)
    const newTask: DraftTask = {
      date: d.toISOString().slice(0, 10),
      type: 'faq',
      title: `${geo.brand_name ?? '品牌'} · 官网 FAQ 补充`,
      budget: 200,
      pricingMode: 'fixed',
      acceptHint: '官网运营',
    }
    changes.push({
      id: nextId(),
      taskIndex: tasks.length,
      category: 'content',
      title: '新增 FAQ 任务',
      description: gaps.find((g) => /FAQ|官网/.test(g)) ?? '补齐官网可引用内容',
      after: formatTaskLine(newTask),
    })
    tasks.push(newTask)
  }

  if (recommendations.length > 0) {
    const rec = recommendations[0]
    const targetIdx = tasks.findIndex((t) => t.type === 'soft_ad') >= 0 ? tasks.findIndex((t) => t.type === 'soft_ad') : 0
    if (targetIdx >= 0 && !tasks[targetIdx].title.includes(rec.slice(0, 6))) {
      const before = tasks[targetIdx].date
      const d = new Date(before)
      d.setDate(d.getDate() + 1)
      const after = d.toISOString().slice(0, 10)
      if (after !== before) {
        changes.push({
          id: nextId(),
          taskIndex: targetIdx,
          category: 'schedule',
          title: '顺延主推任务日期',
          description: `对齐报告建议：${rec}`,
          before,
          after,
        })
        tasks[targetIdx].date = after
      }
    }
  }

  const total = tasks.reduce((s, t) => s + t.budget, 0)
  if (total > available && tasks.length > 0) {
    rationale.push(
      `当前计划 ¥${total} 超出项目可用预算 ¥${available}，将按比例压缩各任务预算。`,
    )
    const ratio = available / total
    tasks.forEach((t, i) => {
      const before = t.budget
      const after = Math.max(100, Math.round(before * ratio))
      if (after !== before) {
        changes.push({
          id: nextId(),
          taskIndex: i,
          category: 'budget',
          title: '压缩任务预算',
          description: '使计划总预算不超过项目可用额度',
          before: `¥${before}`,
          after: `¥${after}`,
        })
        t.budget = after
      }
    })
  }

  if (changes.length === 0) {
    rationale.push('当前计划与 GEO 报告匹配度较高，仅做小幅排期优化。')
    if (tasks.length > 1) {
      const d = new Date(tasks[0].date)
      d.setDate(d.getDate() + 1)
      const after = d.toISOString().slice(0, 10)
      changes.push({
        id: nextId(),
        taskIndex: 0,
        category: 'schedule',
        title: '错开任务启动日',
        description: '避免同日集中发布，利于平台收录节奏',
        before: tasks[0].date,
        after,
      })
      tasks[0].date = after
    }
  }

  const newTotal = tasks.reduce((s, t) => s + t.budget, 0)
  const revisedSummary = `（AI 已优化）基于 GEO 报告调整 ${changes.length} 处，建议总预算 ¥${newTotal.toLocaleString('zh-CN')}，共 ${tasks.length} 项任务。`
  const revisedReasoning = [
    ...rationale,
    '调整依据：内容缺口、未提及平台、项目可用预算与报告投放建议。',
  ]

  const taskChangeCount = changes.length
  changes.unshift({
    id: nextId(),
    category: 'summary',
    title: '更新计划摘要',
    description: '采纳后将同步更新计划说明与预算标签',
    before: String(plan.summary).slice(0, 48) + (String(plan.summary).length > 48 ? '…' : ''),
    after: revisedSummary.slice(0, 48) + '…',
  })

  return {
    planId,
    headline: `AI 调整方案（${taskChangeCount} 项任务变更）`,
    summary:
      '请确认以下修改建议。采纳后将更新任务草稿与计划摘要；您仍可逐项手动编辑。',
    rationale,
    changes,
    revisedTasks: tasks,
    revisedSummary,
    revisedReasoning,
  }
}
