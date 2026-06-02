import { parseJsonFromModel } from './ai-json.js'
import { isMinimaxEnabled, minimaxChat } from './minimax-client.js'

type PlanTaskJson = {
  date: string
  type: string
  title: string
  budget: number
  pricingMode: string
  acceptHint: string
}

type PlanGenerateJson = {
  summary: string
  reasoning: string[]
  riskTips: string[]
  tasks: PlanTaskJson[]
  budgetAllocation: Array<{ label: string; amount: number }>
}

export async function aiEnhancePlanDraft(input: {
  brandName: string
  projectName: string
  mentionRate?: number
  contentGaps: string[]
  recommendations: string[]
  platformSummary: string
  startDate: string
  existingTasks: PlanTaskJson[]
}): Promise<PlanGenerateJson | null> {
  if (!isMinimaxEnabled()) return null
  try {
    const content = await minimaxChat(
      [
        {
          role: 'system',
          content: `你是 GEO 投放计划专家。根据 GEO 分析报告为项目生成 3-5 个可执行任务草稿。
任务 type 仅限：soft_ad, qa, video, faq, paid_article, free_article, hard_ad。
pricingMode 为 fixed 或 quote。budget 为人民币整数。
只输出 JSON：summary（中文一段话）, reasoning（字符串数组2-3条）, riskTips（字符串数组2条）, tasks（数组）, budgetAllocation（label+amount 数组，与 tasks 预算一致）。`,
        },
        {
          role: 'user',
          content: JSON.stringify(input),
        },
      ],
      { temperature: 0.45, maxTokens: 3000 },
    )
    return parseJsonFromModel<PlanGenerateJson>(content)
  } catch (e) {
    console.warn('[ai] plan generate skipped:', e instanceof Error ? e.message : e)
    return null
  }
}

export type RefineProposalJson = {
  headline: string
  summary: string
  rationale: string[]
  changes: Array<{
    id: string
    taskIndex?: number
    category: string
    title: string
    description: string
    before?: string
    after: string
  }>
  revisedTasks: PlanTaskJson[]
  revisedSummary: string
  revisedReasoning: string[]
}

export async function aiEnhanceRefineProposal(input: {
  brandName: string
  mentionRate?: number
  contentGaps: string[]
  recommendations: string[]
  projectAvailable: number
  currentTasks: PlanTaskJson[]
  currentSummary: string
}): Promise<RefineProposalJson | null> {
  if (!isMinimaxEnabled()) return null
  try {
    const content = await minimaxChat(
      [
        {
          role: 'system',
          content: `你是 GEO 投放计划优化顾问。根据 GEO 报告与当前计划，给出调整方案。
category 取：budget, schedule, content, channel, summary。
changes 需 3-8 项，每项含 title, description, before, after；taskIndex 为任务下标（摘要项可无）。
revisedTasks 为采纳后的完整任务列表（与 changes 一致）。
只输出 JSON：headline, summary, rationale, changes, revisedTasks, revisedSummary, revisedReasoning。`,
        },
        {
          role: 'user',
          content: JSON.stringify(input),
        },
      ],
      { temperature: 0.5, maxTokens: 3500 },
    )
    return parseJsonFromModel<RefineProposalJson>(content)
  } catch (e) {
    console.warn('[ai] plan refine skipped:', e instanceof Error ? e.message : e)
    return null
  }
}
