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

export function canTransition(from: TaskStatus, to: TaskStatus): boolean {
  return ALLOWED[from]?.includes(to) ?? false
}

export async function setTaskStatus(
  taskId: string,
  to: TaskStatus,
  extra?: { revisionReason?: string; disputeReason?: string },
) {
  const cur = await query(`SELECT status FROM tasks WHERE id = $1`, [taskId])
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
}

export async function nextDeliverableVersion(taskId: string): Promise<number> {
  const r = await query(`SELECT COALESCE(MAX(version), 0) + 1 AS v FROM deliverables WHERE task_id = $1`, [
    taskId,
  ])
  return Number(r.rows[0].v)
}

/** 发布端验收：submitted → accepted → completed（MVP 演示省略结算中） */
export async function acceptDelivery(taskId: string) {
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
