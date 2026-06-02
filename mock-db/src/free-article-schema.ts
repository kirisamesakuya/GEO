import { newId, query } from './db.js'

export async function ensureFreeArticleSchema() {
  await query(`
    CREATE TABLE IF NOT EXISTS platform_accounts (
      id              VARCHAR(32) PRIMARY KEY,
      publisher_id    VARCHAR(32) NOT NULL REFERENCES users(id),
      platform        VARCHAR(50) NOT NULL,
      account_name    VARCHAR(200) NOT NULL,
      account_label   VARCHAR(200),
      status          VARCHAR(20) NOT NULL DEFAULT 'active',
      created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)

  await query(`
    CREATE TABLE IF NOT EXISTS free_article_details (
      task_id             VARCHAR(32) PRIMARY KEY REFERENCES tasks(id) ON DELETE CASCADE,
      topic               VARCHAR(500) NOT NULL,
      keywords            TEXT,
      style               VARCHAR(50),
      publish_platform    VARCHAR(50) NOT NULL,
      publish_mode        VARCHAR(20) NOT NULL DEFAULT 'scheduled',
      publish_at          TIMESTAMPTZ,
      bound_account_id    VARCHAR(32) REFERENCES platform_accounts(id),
      article_title       VARCHAR(500),
      article_body        TEXT,
      generate_error      TEXT,
      confirmed_at        TIMESTAMPTZ
    )
  `)

  await query(`
    CREATE TABLE IF NOT EXISTS hermes_clients (
      id              VARCHAR(32) PRIMARY KEY,
      publisher_id    VARCHAR(32) NOT NULL REFERENCES users(id),
      machine_name    VARCHAR(200) NOT NULL,
      status          VARCHAR(20) NOT NULL DEFAULT 'offline',
      last_seen_at    TIMESTAMPTZ,
      created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)

  await query(`
    CREATE TABLE IF NOT EXISTS hermes_publish_tasks (
      id              VARCHAR(32) PRIMARY KEY,
      task_id         VARCHAR(32) NOT NULL REFERENCES tasks(id),
      account_id      VARCHAR(32) NOT NULL REFERENCES platform_accounts(id),
      status          VARCHAR(30) NOT NULL DEFAULT 'pending',
      scheduled_at    TIMESTAMPTZ NOT NULL,
      published_url   TEXT,
      screenshot_url  TEXT,
      error_message   TEXT,
      error_stage     VARCHAR(100),
      created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      executed_at     TIMESTAMPTZ
    )
  `)

  await query(`CREATE INDEX IF NOT EXISTS idx_hermes_task ON hermes_publish_tasks(task_id)`)
  await query(`CREATE INDEX IF NOT EXISTS idx_platform_accounts_pub ON platform_accounts(publisher_id)`)

  const accCnt = await query(`SELECT COUNT(*)::int AS c FROM platform_accounts`)
  if (Number(accCnt.rows[0].c) === 0) {
    await query(
      `INSERT INTO platform_accounts (id, publisher_id, platform, account_name, account_label, status) VALUES
       ('pa1', 'u1', 'zhihu', '知乎-南京口腔官方', '主账号', 'active'),
       ('pa2', 'u1', 'wechat', '微信公众号-某某口腔', '服务号', 'active')`,
    )
  }

  const clientCnt = await query(`SELECT COUNT(*)::int AS c FROM hermes_clients`)
  if (Number(clientCnt.rows[0].c) === 0) {
    await query(
      `INSERT INTO hermes_clients (id, publisher_id, machine_name, status, last_seen_at) VALUES
       ('hc1', 'u1', 'DESKTOP-CLINIC-01', 'online', NOW())`,
    )
  }
}

export function mapPlatformAccount(row: Record<string, unknown>) {
  return {
    id: row.id as string,
    publisherId: row.publisher_id as string,
    platform: row.platform as string,
    accountName: row.account_name as string,
    accountLabel: (row.account_label as string) ?? undefined,
    status: row.status as 'active' | 'disabled',
    createdAt: String(row.created_at),
  }
}

export function mapFreeArticleDetail(row: Record<string, unknown>) {
  return {
    taskId: row.task_id as string,
    topic: row.topic as string,
    keywords: (row.keywords as string) ?? undefined,
    style: (row.style as string) ?? undefined,
    publishPlatform: row.publish_platform as string,
    publishMode: row.publish_mode as 'immediate' | 'scheduled',
    publishAt: row.publish_at ? String(row.publish_at) : undefined,
    boundAccountId: (row.bound_account_id as string) ?? undefined,
    articleTitle: (row.article_title as string) ?? undefined,
    articleBody: (row.article_body as string) ?? undefined,
    generateError: (row.generate_error as string) ?? undefined,
    confirmedAt: row.confirmed_at ? String(row.confirmed_at) : undefined,
  }
}

export function mapHermesClient(row: Record<string, unknown>) {
  return {
    id: row.id as string,
    publisherId: row.publisher_id as string,
    machineName: row.machine_name as string,
    status: row.status as 'online' | 'offline',
    lastSeenAt: row.last_seen_at ? String(row.last_seen_at) : undefined,
    createdAt: String(row.created_at),
  }
}

export function mapHermesPublishTask(row: Record<string, unknown>, extras?: {
  platform?: string
  accountName?: string
  taskTitle?: string
  brandName?: string
  publisherName?: string
}) {
  return {
    id: row.id as string,
    taskId: row.task_id as string,
    accountId: row.account_id as string,
    status: row.status as 'pending' | 'executing' | 'success' | 'failed',
    scheduledAt: String(row.scheduled_at),
    publishedUrl: (row.published_url as string) ?? undefined,
    screenshotUrl: (row.screenshot_url as string) ?? undefined,
    errorMessage: (row.error_message as string) ?? undefined,
    errorStage: (row.error_stage as string) ?? undefined,
    createdAt: String(row.created_at),
    executedAt: row.executed_at ? String(row.executed_at) : undefined,
    platform: extras?.platform,
    accountName: extras?.accountName,
    taskTitle: extras?.taskTitle,
    brandName: extras?.brandName,
    publisherName: extras?.publisherName,
  }
}

export async function loadHermesTaskById(id: string) {
  const { rows } = await query(
    `SELECT h.*, pa.platform, pa.account_name, t.title AS task_title, b.name AS brand_name, u.display_name AS publisher_name
     FROM hermes_publish_tasks h
     JOIN platform_accounts pa ON pa.id = h.account_id
     JOIN tasks t ON t.id = h.task_id
     JOIN brands b ON b.id = t.brand_id
     JOIN users u ON u.id = t.publisher_id
     WHERE h.id = $1`,
    [id],
  )
  if (!rows[0]) return null
  const r = rows[0] as Record<string, unknown>
  return mapHermesPublishTask(r, {
    platform: r.platform as string,
    accountName: r.account_name as string,
    taskTitle: r.task_title as string,
    brandName: r.brand_name as string,
    publisherName: r.publisher_name as string,
  })
}

export async function loadFreeArticleBundle(taskId: string) {
  const { rows } = await query(
    `SELECT t.*, b.name AS brand_name, p.name AS project_name, pub.display_name AS publisher_name,
            f.topic, f.keywords, f.style, f.publish_platform, f.publish_mode, f.publish_at,
            f.bound_account_id, f.article_title, f.article_body, f.generate_error, f.confirmed_at,
            pa.platform AS bound_platform, pa.account_name AS bound_account_name
     FROM tasks t
     JOIN brands b ON b.id = t.brand_id
     JOIN users pub ON pub.id = t.publisher_id
     LEFT JOIN projects p ON p.id = t.project_id
     LEFT JOIN free_article_details f ON f.task_id = t.id
     LEFT JOIN platform_accounts pa ON pa.id = f.bound_account_id
     WHERE t.id = $1 AND t.type = 'free_article'`,
    [taskId],
  )
  if (!rows[0]) return null
  const r = rows[0] as Record<string, unknown>

  const hermes = await query(
    `SELECT h.*, pa.platform, pa.account_name
     FROM hermes_publish_tasks h
     JOIN platform_accounts pa ON pa.id = h.account_id
     WHERE h.task_id = $1
     ORDER BY h.created_at DESC`,
    [taskId],
  )

  return {
    task: {
      id: r.id as string,
      brandId: r.brand_id as string,
      brandName: r.brand_name as string,
      projectId: (r.project_id as string) ?? undefined,
      projectName: (r.project_name as string) ?? undefined,
      type: 'free_article' as const,
      typeLabel: '免费文章',
      title: (r.article_title as string) || (r.title as string),
      description: r.topic as string,
      budget: Number(r.budget),
      pricingMode: r.pricing_mode as string,
      dueDate: String(r.due_date).slice(0, 10),
      scheduledDate: String(r.scheduled_date).slice(0, 10),
      priority: r.priority as string,
      status: r.status as string,
      acceptanceCriteria: (r.acceptance_criteria as string[]) ?? [],
      publisherId: r.publisher_id as string,
      publisherName: r.publisher_name as string,
    },
    article: {
      taskId: r.id as string,
      topic: (r.topic as string) ?? '',
      keywords: (r.keywords as string) ?? undefined,
      style: (r.style as string) ?? undefined,
      publishPlatform: (r.publish_platform as string) ?? '',
      publishMode: ((r.publish_mode as string) ?? 'scheduled') as 'immediate' | 'scheduled',
      publishAt: r.publish_at ? String(r.publish_at) : undefined,
      boundAccountId: (r.bound_account_id as string) ?? undefined,
      boundAccountName: (r.bound_account_name as string) ?? undefined,
      boundPlatform: (r.bound_platform as string) ?? undefined,
      articleTitle: (r.article_title as string) ?? undefined,
      articleBody: (r.article_body as string) ?? undefined,
      generateError: (r.generate_error as string) ?? undefined,
      confirmedAt: r.confirmed_at ? String(r.confirmed_at) : undefined,
    },
    hermesJobs: hermes.rows.map((h) => {
      const row = h as Record<string, unknown>
      return mapHermesPublishTask(row, {
        platform: row.platform as string,
        accountName: row.account_name as string,
      })
    }),
  }
}

export { newId }
