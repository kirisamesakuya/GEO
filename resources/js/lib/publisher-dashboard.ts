import {
  countTasksInStatuses,
  PUBLISHER_ACTION_STATUSES,
  PUBLISHER_KPI_GROUPS,
  type PublisherKpiGroup,
} from '@/lib/publisher-task-kpis'
import type { GeoAnalysis, Project, Task } from '@/types'

export type DashboardRange = 'today' | '7d' | 'all'

const TZ = 'Asia/Shanghai'

function parseYmdInShanghai(value: string): { y: number; m: number; d: number } | null {
  const day = value.includes('T') ? value.slice(0, 10) : value.slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null
  const [y, m, d] = day.split('-').map(Number)
  return { y, m, d }
}

function shanghaiTodayParts(): { y: number; m: number; d: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const y = Number(parts.find((p) => p.type === 'year')?.value)
  const m = Number(parts.find((p) => p.type === 'month')?.value)
  const d = Number(parts.find((p) => p.type === 'day')?.value)
  return { y, m, d }
}

function daysBetween(
  a: { y: number; m: number; d: number },
  b: { y: number; m: number; d: number },
): number {
  const da = Date.UTC(a.y, a.m - 1, a.d)
  const db = Date.UTC(b.y, b.m - 1, b.d)
  return Math.round((db - da) / 86_400_000)
}

export function inDashboardRange(dateStr: string | undefined, range: DashboardRange): boolean {
  if (range === 'all' || !dateStr) return range === 'all'
  const parsed = parseYmdInShanghai(dateStr)
  if (!parsed) return false
  const today = shanghaiTodayParts()
  const diff = daysBetween(parsed, today)
  if (range === 'today') return diff === 0
  if (range === '7d') return diff >= 0 && diff <= 6
  return true
}

export function taskActivityDate(task: Task): string {
  return task.createdAt ?? task.scheduledDate
}

export function filterTasksByRange(tasks: Task[], range: DashboardRange): Task[] {
  if (range === 'all') return tasks
  return tasks.filter((t) => inDashboardRange(taskActivityDate(t), range))
}

export function filterGeoByRange(analyses: GeoAnalysis[], range: DashboardRange): GeoAnalysis[] {
  if (range === 'all') return analyses
  return analyses.filter((a) => inDashboardRange(a.createdAt, range))
}

export interface PublisherDashboardKpi {
  group: PublisherKpiGroup
  count: number
}

export interface PublisherDashboardStats {
  kpis: PublisherDashboardKpi[]
  geoTotal: number
  geoSuccess: number
  geoRunning: number
  recentGeo: GeoAnalysis[]
  activeProjects: number
}

export function buildPublisherDashboardStats(
  tasks: Task[],
  geoAnalyses: GeoAnalysis[],
  projects: Project[],
  range: DashboardRange,
): PublisherDashboardStats {
  const rangedTasks = filterTasksByRange(tasks, range)
  const rangedGeo = filterGeoByRange(geoAnalyses, range)

  const kpis = PUBLISHER_KPI_GROUPS.map((group) => ({
    group,
    count: countTasksInStatuses(rangedTasks, group.statuses),
  }))

  return {
    kpis,
    geoTotal: rangedGeo.length,
    geoSuccess: rangedGeo.filter(
      (a) => a.status === 'success' || a.status === 'partial_success',
    ).length,
    geoRunning: rangedGeo.filter((a) => a.status === 'running' || a.status === 'pending').length,
    recentGeo: [...rangedGeo]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 3),
    activeProjects: projects.filter((p) => p.status === 'active').length,
  }
}

export type TodoKind = 'accept' | 'quote' | 'article' | 'dispute' | 'revision'

export interface PublisherTodoItem {
  id: string
  kind: TodoKind
  title: string
  subtitle: string
  href: string
  sortKey: string
}

const TODO_PRIORITY: Record<TodoKind, number> = {
  dispute: 0,
  accept: 1,
  revision: 2,
  quote: 3,
  article: 4,
}

export function buildPublisherTodos(tasks: Task[], range: DashboardRange): PublisherTodoItem[] {
  const ranged = filterTasksByRange(tasks, range)
  const items: PublisherTodoItem[] = []

  for (const t of ranged) {
    if (t.status === 'submitted') {
      items.push({
        id: `accept-${t.id}`,
        kind: 'accept',
        title: t.title,
        subtitle: `${t.brandName} · 待验收`,
        href: `/publisher/tasks/${t.id}`,
        sortKey: taskActivityDate(t),
      })
    } else if (t.status === 'revision') {
      items.push({
        id: `revision-${t.id}`,
        kind: 'revision',
        title: t.title,
        subtitle: `${t.brandName} · 返修跟进`,
        href: `/publisher/tasks/${t.id}`,
        sortKey: taskActivityDate(t),
      })
    } else if (t.status === 'quoted') {
      items.push({
        id: `quote-${t.id}`,
        kind: 'quote',
        title: t.title,
        subtitle: `${t.brandName} · 待选接单方`,
        href: `/publisher/tasks/${t.id}`,
        sortKey: taskActivityDate(t),
      })
    } else if (t.status === 'dispute') {
      items.push({
        id: `dispute-${t.id}`,
        kind: 'dispute',
        title: t.title,
        subtitle: `${t.brandName} · 争议处理中`,
        href: `/publisher/tasks/${t.id}`,
        sortKey: taskActivityDate(t),
      })
    } else if (
      t.type === 'free_article' &&
      (t.status === 'pending_confirm' || t.status === 'hermes_pending')
    ) {
      items.push({
        id: `article-${t.id}`,
        kind: 'article',
        title: t.title,
        subtitle: `${t.brandName} · ${t.status === 'pending_confirm' ? '待确认文章' : '待发布'}`,
        href: `/publisher/free-articles/${t.id}`,
        sortKey: taskActivityDate(t),
      })
    }
  }

  return items
    .sort((a, b) => {
      const p = TODO_PRIORITY[a.kind] - TODO_PRIORITY[b.kind]
      if (p !== 0) return p
      return b.sortKey.localeCompare(a.sortKey)
    })
    .slice(0, 8)
}

export function kpiTasksLink(kpiId: string): string {
  return `/publisher/tasks?kpi=${encodeURIComponent(kpiId)}`
}

export { PUBLISHER_ACTION_STATUSES }
