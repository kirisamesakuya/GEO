import { MVP_TASK_TYPES } from '@/lib/task-types'
import type { PlatformConfigCategory, PlatformConfigItem } from '@/types'

export type TaskCategoryDraft = { name: string; code: string }
export type IndustryDraft = { name: string }
export type AcceptanceDraft = { name: string; criteria: string[] }
export type SensitiveRuleDraft = {
  name: string
  ruleType: 'keyword' | 'regex'
  pattern: string
  note: string
}

export type ConfigDraft =
  | { category: 'task_category'; data: TaskCategoryDraft }
  | { category: 'industry'; data: IndustryDraft }
  | { category: 'acceptance_default'; data: AcceptanceDraft }
  | { category: 'sensitive_rule'; data: SensitiveRuleDraft }

export function emptyDraft(category: PlatformConfigCategory): ConfigDraft {
  switch (category) {
    case 'task_category':
      return { category, data: { name: '', code: MVP_TASK_TYPES[0]?.value ?? 'soft_ad' } }
    case 'industry':
      return { category, data: { name: '' } }
    case 'acceptance_default':
      return { category, data: { name: '', criteria: [''] } }
    case 'sensitive_rule':
      return {
        category,
        data: { name: '', ruleType: 'keyword', pattern: '', note: '' },
      }
  }
}

export function draftFromItem(item: PlatformConfigItem): ConfigDraft {
  const p = item.payload
  switch (item.category) {
    case 'task_category':
      return {
        category: 'task_category',
        data: {
          name: item.name,
          code: String(p.code ?? ''),
        },
      }
    case 'industry':
      return { category: 'industry', data: { name: item.name } }
    case 'acceptance_default': {
      const raw = p.criteria
      const criteria = Array.isArray(raw)
        ? raw.map(String).filter(Boolean)
        : typeof raw === 'string'
          ? raw.split('\n').map((s) => s.trim()).filter(Boolean)
          : []
      return {
        category: 'acceptance_default',
        data: { name: item.name, criteria: criteria.length ? criteria : [''] },
      }
    }
    case 'sensitive_rule':
      return {
        category: 'sensitive_rule',
        data: {
          name: item.name,
          ruleType: p.ruleType === 'regex' ? 'regex' : 'keyword',
          pattern: String(p.pattern ?? ''),
          note: String(p.note ?? ''),
        },
      }
  }
}

export function payloadFromDraft(draft: ConfigDraft): Record<string, unknown> {
  switch (draft.category) {
    case 'task_category':
      return { code: draft.data.code.trim() }
    case 'industry':
      return {}
    case 'acceptance_default':
      return {
        criteria: draft.data.criteria.map((c) => c.trim()).filter(Boolean),
      }
    case 'sensitive_rule':
      return {
        ruleType: draft.data.ruleType,
        pattern: draft.data.pattern.trim(),
        ...(draft.data.note.trim() ? { note: draft.data.note.trim() } : {}),
      }
  }
}

export function validateDraft(draft: ConfigDraft): string | null {
  switch (draft.category) {
    case 'task_category':
      if (!draft.data.name.trim()) return '请填写品类名称'
      if (!draft.data.code.trim()) return '请选择或填写类型编码'
      return null
    case 'industry':
      if (!draft.data.name.trim()) return '请填写行业名称'
      return null
    case 'acceptance_default':
      if (!draft.data.name.trim()) return '请填写模板名称'
      if (!draft.data.criteria.some((c) => c.trim())) return '请至少填写一条验收标准'
      return null
    case 'sensitive_rule':
      if (!draft.data.name.trim()) return '请填写规则名称'
      if (!draft.data.pattern.trim()) return '请填写匹配关键词或正则表达式'
      return null
  }
}

export function displayNameFromDraft(draft: ConfigDraft): string {
  return draft.category === 'industry' ? draft.data.name.trim() : draft.data.name.trim()
}

export function payloadSummary(item: PlatformConfigItem): string {
  const p = item.payload
  switch (item.category) {
    case 'task_category':
      return `编码：${String(p.code ?? '—')}`
    case 'industry':
      return '—'
    case 'acceptance_default': {
      const list = Array.isArray(p.criteria) ? (p.criteria as string[]) : []
      return list.length ? `${list.length} 条：${list.slice(0, 2).join('；')}${list.length > 2 ? '…' : ''}` : '—'
    }
    case 'sensitive_rule': {
      const type = p.ruleType === 'regex' ? '正则' : '关键词'
      return `${type} · ${String(p.pattern ?? '')}`
    }
  }
}

export { MVP_TASK_TYPES }
