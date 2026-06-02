import { newId, query } from './db.js'

export async function ensureWebsiteOrderSchema() {
  await query(`
    CREATE TABLE IF NOT EXISTS website_orders (
      id              VARCHAR(32) PRIMARY KEY,
      brand_id        VARCHAR(32) NOT NULL REFERENCES brands(id),
      publisher_id    VARCHAR(32) NOT NULL REFERENCES users(id),
      assignee_admin_id VARCHAR(32) REFERENCES users(id),
      page_type       VARCHAR(50) NOT NULL,
      page_goal       VARCHAR(100) NOT NULL,
      status          VARCHAR(30) NOT NULL DEFAULT 'draft',
      materials       JSONB NOT NULL DEFAULT '{}',
      preview_html    TEXT,
      preview_url     TEXT,
      preview_confirmed_at TIMESTAMPTZ,
      deploy_requirements JSONB NOT NULL DEFAULT '{}',
      deployed_url    TEXT,
      deploy_screenshot_url TEXT,
      delivery_note   TEXT,
      generate_error  TEXT,
      created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)

  await query(`
    CREATE TABLE IF NOT EXISTS website_order_revisions (
      id              VARCHAR(32) PRIMARY KEY,
      order_id        VARCHAR(32) NOT NULL REFERENCES website_orders(id) ON DELETE CASCADE,
      content         TEXT NOT NULL,
      created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)

  await query(`ALTER TABLE website_orders ADD COLUMN IF NOT EXISTS assignee_admin_id VARCHAR(32) REFERENCES users(id)`)
  await query(`ALTER TABLE website_orders ADD COLUMN IF NOT EXISTS preview_html TEXT`)
  await query(`ALTER TABLE website_orders ADD COLUMN IF NOT EXISTS preview_confirmed_at TIMESTAMPTZ`)
  await query(`ALTER TABLE website_orders ADD COLUMN IF NOT EXISTS deployed_url TEXT`)
  await query(`ALTER TABLE website_orders ADD COLUMN IF NOT EXISTS deploy_screenshot_url TEXT`)
  await query(`ALTER TABLE website_orders ADD COLUMN IF NOT EXISTS delivery_note TEXT`)
  await query(`ALTER TABLE website_orders ADD COLUMN IF NOT EXISTS generate_error TEXT`)
}

export function mapWebsiteOrder(row: Record<string, unknown>) {
  return {
    id: row.id as string,
    brandId: row.brand_id as string,
    brandName: row.brand_name as string | undefined,
    publisherId: row.publisher_id as string,
    publisherName: row.publisher_name as string | undefined,
    assigneeAdminId: (row.assignee_admin_id as string) ?? undefined,
    assigneeName: row.assignee_name as string | undefined,
    pageType: row.page_type as string,
    pageGoal: row.page_goal as string,
    status: row.status as string,
    materials: (row.materials as Record<string, unknown>) ?? {},
    previewHtml: (row.preview_html as string) ?? undefined,
    previewUrl: (row.preview_url as string) ?? undefined,
    previewConfirmedAt: row.preview_confirmed_at ? String(row.preview_confirmed_at) : undefined,
    deployRequirements: (row.deploy_requirements as Record<string, unknown>) ?? {},
    deployedUrl: (row.deployed_url as string) ?? undefined,
    deployScreenshotUrl: (row.deploy_screenshot_url as string) ?? undefined,
    deliveryNote: (row.delivery_note as string) ?? undefined,
    generateError: (row.generate_error as string) ?? undefined,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  }
}

export { newId }
