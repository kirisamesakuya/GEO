import type { Task, TaskStatus } from '@/types'

export type PublisherKpiId = 'open' | 'delivering' | 'pending_accept' | 'completed' | 'action_required'

export interface PublisherKpiGroup {
  id: PublisherKpiId
  label: string
  statuses: TaskStatus[]
  highlight?: boolean
}

/** 商家需在驾驶舱/任务列表关注的任务状态 */
export const PUBLISHER_ACTION_STATUSES: TaskStatus[] = [
  'submitted',
  'revision',
  'quoted',
  'pending_confirm',
  'hermes_pending',
  'dispute',
]

export const PUBLISHER_KPI_GROUPS: PublisherKpiGroup[] = [
  { id: 'open', label: '待接单', statuses: ['open', 'quoted'] },
  { id: 'delivering', label: '交付中', statuses: ['assigned', 'delivering'] },
  {
    id: 'pending_accept',
    label: '待验收',
    statuses: ['submitted', 'revision'],
    highlight: true,
  },
  { id: 'completed', label: '已完成', statuses: ['accepted', 'settlement', 'completed'] },
  {
    id: 'action_required',
    label: '待处理',
    statuses: PUBLISHER_ACTION_STATUSES,
    highlight: true,
  },
]

export function getPublisherKpiById(id: string): PublisherKpiGroup | undefined {
  return PUBLISHER_KPI_GROUPS.find((g) => g.id === id)
}

export function countTasksInStatuses(tasks: Task[], statuses: TaskStatus[]): number {
  return tasks.filter((t) => statuses.includes(t.status)).length
}
