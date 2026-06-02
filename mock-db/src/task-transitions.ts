import { newId, query } from './db.js'

export type TaskStatus =
  | 'draft'
  | 'open'
  | 'quoted'
  | 'assigned'
  | 'delivering'
  | 'submitted'
  | 'revision'
  | 'accepted'
  | 'completed'
  | 'cancelled'
  | 'dispute'

const ALLOWED: Record<TaskStatus, TaskStatus[]> = {
  draft: ['open', 'cancelled'],
  open: ['cancelled', 'assigned', 'quoted'],
  quoted: ['cancelled', 'assigned'],
  assigned: ['delivering', 'cancelled', 'dispute'],
  delivering: ['submitted', 'dispute'],
  submitted: ['accepted', 'revision', 'dispute'],
  revision: ['delivering', 'submitted', 'dispute'],
  accepted: ['completed'],
  completed: [],
  cancelled: [],
  dispute: ['accepted', 'revision', 'cancelled', 'completed'],
}

const FROZEN_STATUSES: TaskStatus[] = [
  'open',
  'quoted',
  'assigned',
  'delivering',
  'submitted',
  'revision',
  'dispute',
]

const SPENT_STATUSES: TaskStatus[] = ['accepted', 'completed']

export function canTransition(from: TaskStatus, to: TaskStatus): boolean {
  return ALLOWED[from]?.includes(to) ?? false
}

export async function recalculateProjectBudget(projectId: string) {
  await query(
    `UPDATE projects p SET
       frozen_budget = COALESCE(s.frozen_budget, 0),
       spent_budget = COALESCE(s.spent_budget, 0),
       available_budget = GREATEST(
         p.total_budget - COALESCE(s.frozen_budget, 0) - COALESCE(s.spent_budget, 0),
         0
       )
     FROM (
       SELECT project_id,
              COALESCE(SUM(budget) FILTER (WHERE status = ANY($2::varchar[])), 0) AS frozen_budget,
              COALESCE(SUM(budget) FILTER (WHERE status = ANY($3::varchar[])), 0) AS spent_budget
       FROM tasks
       WHERE project_id = $1
       GROUP BY project_id
     ) s
     WHERE p.id = $1 AND p.id = s.project_id`,
    [projectId, FROZEN_STATUSES, SPENT_STATUSES],
  )

  await query(
    `UPDATE projects
     SET frozen_budget = 0,
         spent_budget = 0,
         available_budget = total_budget
     WHERE id = $1
       AND NOT EXISTS (SELECT 1 FROM tasks WHERE project_id = $1)`,
    [projectId],
  )
}

export async function recalculateAllProjectBudgets() {
  const projects = await query(`SELECT id FROM projects`)
  for (const project of projects.rows) {
    await recalculateProjectBudget(project.id)
  }
}

export async function setTaskStatus(
  taskId: string,
  to: TaskStatus,
  extra?: { revisionReason?: string; disputeReason?: string },
) {
  const cur = await query(`SELECT status, project_id FROM tasks WHERE id = $1`, [taskId])
  const from = cur.rows[0]?.status as TaskStatus
  if (!from || !canTransition(from, to)) {
    throw new Error(`不允许从 ${from} 变更为 ${to}`)
  }
  await query(
    `UPDATE tasks SET status = $1,
      revision_reason = COALESCE($2, revision_reason),
      dispute_reason = COALESCE($3, dispute_reason)
     WHERE id = $4`,
    [to, extra?.revisionReason ?? null, extra?.disputeReason ?? null, taskId],
  )
  const projectId = cur.rows[0].project_id as string | null
  if (projectId) {
    await recalculateProjectBudget(projectId)
  }
}

export async function assignProvider(
  taskId: string,
  providerId: string,
  assigneeName: string,
  assigneeType: string,
) {
  await query(
    `UPDATE tasks SET assignee_provider_id = $1, assignee_name = $2, assignee_type = $3, status = 'assigned'
     WHERE id = $4`,
    [providerId, assigneeName, assigneeType, taskId],
  )
  const task = await query(`SELECT project_id FROM tasks WHERE id = $1`, [taskId])
  if (task.rows[0]?.project_id) {
    await recalculateProjectBudget(task.rows[0].project_id)
  }
}

export async function nextDeliverableVersion(taskId: string): Promise<number> {
  const r = await query(`SELECT COALESCE(MAX(version), 0) + 1 AS v FROM deliverables WHERE task_id = $1`, [
    taskId,
  ])
  return Number(r.rows[0].v)
}

/** 发布端验收：submitted → accepted → completed（MVP 演示省略结算中） */
export async function acceptDelivery(taskId: string) {
  const cur = await query(`SELECT status FROM tasks WHERE id = $1`, [taskId])
  const from = cur.rows[0]?.status as TaskStatus
  if (from !== 'submitted') {
    throw new Error('仅「待验收」状态可验收通过')
  }
  await setTaskStatus(taskId, 'accepted')
  await setTaskStatus(taskId, 'completed')
}

export async function insertDeliverable(
  taskId: string,
  payload: { links?: string[]; note: string },
) {
  const version = await nextDeliverableVersion(taskId)
  const id = newId('d')
  const links = payload.links?.length ? payload.links : []
  if (links.length === 0 && !payload.note.trim()) {
    throw new Error('链接、截图说明或交付说明至少填写一项')
  }
  await query(
    `INSERT INTO deliverables (id, task_id, version, links, note) VALUES ($1,$2,$3,$4,$5)`,
    [id, taskId, version, JSON.stringify(links), payload.note],
  )
  return { id, version }
}
