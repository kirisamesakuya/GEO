import { newId, query } from './db.js'
import { seedPublisherWalletsIfEmpty } from './publisher-wallet.js'

export type ConfigCategory =
  | 'task_category'
  | 'industry'
  | 'acceptance_default'
  | 'sensitive_rule'

const SEED: Array<{
  category: ConfigCategory
  name: string
  payload: Record<string, unknown>
}> = [
  { category: 'task_category', name: '软广', payload: { code: 'soft_ad' } },
  { category: 'task_category', name: '硬广', payload: { code: 'hard_ad' } },
  { category: 'task_category', name: '视频制作/发布', payload: { code: 'video' } },
  { category: 'task_category', name: '问答任务', payload: { code: 'qa' } },
  { category: 'task_category', name: '付费文章', payload: { code: 'paid_article' } },
  { category: 'industry', name: '医美/口腔', payload: {} },
  { category: 'industry', name: '教育', payload: {} },
  { category: 'industry', name: '企业服务/SaaS', payload: {} },
  {
    category: 'acceptance_default',
    name: '软文通用验收',
    payload: { criteria: ['发布链接可访问', '字数与结构符合要求', '无违规疗效承诺'] },
  },
  {
    category: 'acceptance_default',
    name: '视频通用验收',
    payload: { criteria: ['视频链接可访问', '时长符合约定', '含品牌与预约信息'] },
  },
  {
    category: 'sensitive_rule',
    name: '禁止疗效承诺',
    payload: { pattern: '根治|100%有效|保证治愈' },
  },
  {
    category: 'sensitive_rule',
    name: '禁止虚假宣传',
    payload: { pattern: '全国第一|唯一指定' },
  },
]

export async function ensureExtendedSchema() {
  await query(`
    CREATE TABLE IF NOT EXISTS platform_config_items (
      id VARCHAR(32) PRIMARY KEY,
      category VARCHAR(30) NOT NULL,
      name VARCHAR(200) NOT NULL,
      payload JSONB NOT NULL DEFAULT '{}',
      status VARCHAR(20) NOT NULL DEFAULT 'active',
      ref_count INT NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)
  await query(`
    CREATE TABLE IF NOT EXISTS config_change_logs (
      id VARCHAR(32) PRIMARY KEY,
      config_id VARCHAR(32) REFERENCES platform_config_items(id),
      action VARCHAR(20) NOT NULL,
      operator_id VARCHAR(32) REFERENCES users(id),
      detail TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)
  await query(`
    CREATE TABLE IF NOT EXISTS provider_resources (
      id VARCHAR(32) PRIMARY KEY,
      provider_id VARCHAR(32) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      resource_type VARCHAR(20) NOT NULL DEFAULT 'media',
      media_platform VARCHAR(50),
      name VARCHAR(200) NOT NULL,
      logo_url TEXT,
      url TEXT,
      price_range VARCHAR(100),
      note TEXT,
      status VARCHAR(20) NOT NULL DEFAULT 'active',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)
  await query(
    `ALTER TABLE provider_resources ADD COLUMN IF NOT EXISTS resource_type VARCHAR(20) NOT NULL DEFAULT 'media'`,
  )
  await query(
    `ALTER TABLE provider_resources ADD COLUMN IF NOT EXISTS media_platform VARCHAR(50)`,
  )
  await query(`ALTER TABLE provider_resources ADD COLUMN IF NOT EXISTS logo_url TEXT`)
  await query(
    `ALTER TABLE provider_resources ADD COLUMN IF NOT EXISTS media_attribute VARCHAR(30)`,
  )
  await query(
    `ALTER TABLE onboarding_applications ADD COLUMN IF NOT EXISTS case_note TEXT`,
  )
  await query(`
    CREATE TABLE IF NOT EXISTS onboarding_review_logs (
      id VARCHAR(32) PRIMARY KEY,
      application_id VARCHAR(32) NOT NULL REFERENCES onboarding_applications(id) ON DELETE CASCADE,
      action VARCHAR(30) NOT NULL,
      reason TEXT,
      operator_id VARCHAR(32) REFERENCES users(id),
      operator_name VARCHAR(100),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)
  await query(`ALTER TABLE projects ALTER COLUMN end_date DROP NOT NULL`)

  await query(`ALTER TABLE tasks ADD COLUMN IF NOT EXISTS brand_id VARCHAR(32) REFERENCES brands(id)`)
  await query(`ALTER TABLE tasks ALTER COLUMN project_id DROP NOT NULL`)
  await query(`
    UPDATE tasks t SET brand_id = p.brand_id
    FROM projects p
    WHERE t.project_id = p.id AND t.brand_id IS NULL
  `)
  await query(`CREATE INDEX IF NOT EXISTS idx_tasks_brand ON tasks(brand_id)`)

  const cnt = await query(`SELECT COUNT(*)::int AS c FROM platform_config_items`)
  if (Number(cnt.rows[0].c) === 0) {
    for (const item of SEED) {
      const id = newId('cfg')
      await query(
        `INSERT INTO platform_config_items (id, category, name, payload, status) VALUES ($1,$2,$3,$4,'active')`,
        [id, item.category, item.name, JSON.stringify(item.payload)],
      )
    }
  }

  const resCnt = await query(`SELECT COUNT(*)::int AS c FROM provider_resources`)
  if (Number(resCnt.rows[0].c) === 0) {
    await query(
      `INSERT INTO provider_resources (id, provider_id, resource_type, media_platform, name, logo_url, url, price_range, note, status) VALUES
       ('res1','u2','media','zhihu','知乎医疗号专栏','https://static.zhihu.com/heifetz/favicon.ico','https://zhihu.com/example','¥300-¥800','口腔医美垂类', 'active'),
       ('res2','u2','media','douyin','抖音口播案例库','https://www.douyin.com/favicon.ico','https://douyin.com/example','¥500-¥2000','30-60秒口播', 'active')`,
    )
  }

  await query(
    `INSERT INTO app_config (key, value) VALUES ('demo_password', '123456')
     ON CONFLICT (key) DO NOTHING`,
  )

  await seedPublisherWalletsIfEmpty()
}

export async function logConfigChange(
  configId: string,
  action: string,
  operatorId: string | null,
  detail: string,
) {
  await query(
    `INSERT INTO config_change_logs (id, config_id, action, operator_id, detail) VALUES ($1,$2,$3,$4,$5)`,
    [newId('log'), configId, action, operatorId, detail],
  )
}

export function mapConfigItem(row: Record<string, unknown>) {
  return {
    id: row.id as string,
    category: row.category as ConfigCategory,
    name: row.name as string,
    payload: (row.payload as Record<string, unknown>) ?? {},
    status: row.status as 'active' | 'disabled',
    refCount: Number(row.ref_count ?? 0),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  }
}

export function mapProviderResource(row: Record<string, unknown>) {
  const resourceType = (row.resource_type as string) === 'other' ? 'other' : 'media'
  return {
    id: row.id as string,
    providerId: row.provider_id as string,
    resourceType,
    mediaPlatform: (row.media_platform as string) ?? undefined,
    mediaAttribute: (row.media_attribute as string) ?? undefined,
    name: row.name as string,
    logoUrl: (row.logo_url as string) ?? undefined,
    url: (row.url as string) ?? undefined,
    priceRange: (row.price_range as string) ?? undefined,
    note: (row.note as string) ?? undefined,
    status: row.status as 'active' | 'disabled',
    createdAt: String(row.created_at),
  }
}
