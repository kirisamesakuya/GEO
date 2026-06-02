import { newId, query } from './db.js'

export type BrandingRow = {
  id: string
  name: string
  logo_url: string | null
  contact_info: string | null
  footer_text: string | null
  watermark_text: string | null
  is_default: boolean
  status: string
  created_at: string
  updated_at: string
}

export function mapReportBranding(row: BrandingRow) {
  return {
    id: row.id,
    name: row.name,
    logoUrl: row.logo_url ?? undefined,
    contactInfo: row.contact_info ?? undefined,
    footerText: row.footer_text ?? undefined,
    watermarkText: row.watermark_text ?? undefined,
    isDefault: row.is_default,
    status: row.status as 'active' | 'disabled',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export async function ensureGeoReportSchema() {
  await query(`
    CREATE TABLE IF NOT EXISTS geo_report_branding (
      id              VARCHAR(32) PRIMARY KEY,
      name            VARCHAR(200) NOT NULL,
      logo_url        TEXT,
      contact_info    TEXT,
      footer_text     TEXT,
      watermark_text  TEXT,
      is_default      BOOLEAN NOT NULL DEFAULT FALSE,
      status          VARCHAR(20) NOT NULL DEFAULT 'active',
      created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)

  await query(`
    CREATE TABLE IF NOT EXISTS geo_report_branding_logs (
      id              VARCHAR(32) PRIMARY KEY,
      branding_id     VARCHAR(32) REFERENCES geo_report_branding(id),
      action          VARCHAR(30) NOT NULL,
      operator_id     VARCHAR(32) REFERENCES users(id),
      detail          TEXT NOT NULL,
      created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)

  await query(`
    CREATE TABLE IF NOT EXISTS geo_report_downloads (
      id                  VARCHAR(32) PRIMARY KEY,
      analysis_id         VARCHAR(32) NOT NULL REFERENCES geo_analyses(id),
      user_id             VARCHAR(32) NOT NULL REFERENCES users(id),
      branding_id         VARCHAR(32) REFERENCES geo_report_branding(id),
      branding_snapshot   JSONB NOT NULL DEFAULT '{}',
      created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)

  await query(`ALTER TABLE geo_analyses ADD COLUMN IF NOT EXISTS downloaded_at TIMESTAMPTZ`)

  const cnt = await query(`SELECT COUNT(*)::int AS c FROM geo_report_branding`)
  if (Number(cnt.rows[0].c) === 0) {
    await query(
      `INSERT INTO geo_report_branding (id, name, logo_url, contact_info, footer_text, watermark_text, is_default, status) VALUES
       ('grb-default', 'GEO 投放助手', NULL, 'support@geo-assistant.example · 400-000-0000',
        '本报告由 GEO 投放助手生成，数据仅供参考', 'GEO 投放助手', TRUE, 'active'),
       ('grb-partner', '智汇增长服务商', NULL, 'contact@zhihui.example · 021-88886666',
        '智汇增长 · 专业 GEO 交付', '智汇增长', FALSE, 'active')`,
    )
  }
}

export async function getDefaultBranding() {
  const { rows } = await query(
    `SELECT * FROM geo_report_branding WHERE is_default = TRUE AND status = 'active' LIMIT 1`,
  )
  if (rows[0]) return mapReportBranding(rows[0] as BrandingRow)
  const fallback = await query(
    `SELECT * FROM geo_report_branding WHERE status = 'active' ORDER BY created_at LIMIT 1`,
  )
  return fallback.rows[0] ? mapReportBranding(fallback.rows[0] as BrandingRow) : null
}

export async function getBrandingById(id: string) {
  const { rows } = await query(`SELECT * FROM geo_report_branding WHERE id = $1`, [id])
  return rows[0] ? mapReportBranding(rows[0] as BrandingRow) : null
}

export async function logBrandingChange(
  brandingId: string,
  action: string,
  operatorId: string | null,
  detail: string,
) {
  await query(
    `INSERT INTO geo_report_branding_logs (id, branding_id, action, operator_id, detail) VALUES ($1,$2,$3,$4,$5)`,
    [newId('gbl'), brandingId, action, operatorId, detail],
  )
}

export { newId }
