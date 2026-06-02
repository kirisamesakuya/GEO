import type { PricingMode, TaskType } from '@/types'

/** MVP PRD v1.1 允许的任务类型（不含建站/网站优化） */
export const MVP_TASK_TYPES: Array<{ value: TaskType; label: string }> = [
  { value: 'free_article', label: '免费文章' },
  { value: 'paid_article', label: '付费文章' },
  { value: 'soft_ad', label: '软广' },
  { value: 'hard_ad', label: '硬广' },
  { value: 'video', label: '视频制作/发布' },
  { value: 'qa', label: '问答任务' },
  { value: 'faq', label: '官网 FAQ' },
]

/** C2C 任务大厅：付费广告投放（不含免费文章） */
export const PAID_AD_TASK_TYPES = MVP_TASK_TYPES.filter((t) => t.value !== 'free_article')

export function isPaidAdTaskType(type: TaskType): boolean {
  return type !== 'free_article'
}

export const PRICING_MODES: Array<{ value: PricingMode; label: string }> = [
  { value: 'free', label: '免费' },
  { value: 'fixed', label: '一口价' },
  { value: 'quote', label: '报价型' },
]

export function taskTypeLabel(type: TaskType): string {
  return MVP_TASK_TYPES.find((t) => t.value === type)?.label ?? type
}
