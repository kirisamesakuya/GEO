import { newId, query } from './db.js'

export type FreeGeoArticleStatus =
  | 'draft'
  | 'generating'
  | 'generated'
  | 'edited'
  | 'saved'
  | 'pending_publish'
  | 'published'
  | 'publish_failed'
  | 'converted_task'
  | 'failed'

export async function ensureFreeGeoArticleSchema() {
  await query(`
    CREATE TABLE IF NOT EXISTS free_geo_articles (
      id               VARCHAR(32) PRIMARY KEY,
      user_id          VARCHAR(32) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      brand_id         VARCHAR(32) REFERENCES brands(id),
      brand_name       VARCHAR(200) NOT NULL,
      industry         VARCHAR(100) NOT NULL,
      business_description TEXT NOT NULL,
      target_keywords  JSONB NOT NULL DEFAULT '[]',

      article_theme    TEXT,
      article_type     VARCHAR(50) NOT NULL,
      article_tone     VARCHAR(50),
      word_range       VARCHAR(20) NOT NULL,

      publish_platform  VARCHAR(50) NOT NULL,
      status            VARCHAR(30) NOT NULL DEFAULT 'draft',
      generated_at      TIMESTAMPTZ,
      last_edited_at    TIMESTAMPTZ,

      latest_version_id VARCHAR(32),
      hermes_task_id    VARCHAR(32),

      converted_task_id VARCHAR(32) REFERENCES tasks(id),
      created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)

  await query(`
    CREATE TABLE IF NOT EXISTS free_geo_article_versions (
      id          VARCHAR(32) PRIMARY KEY,
      article_id  VARCHAR(32) NOT NULL REFERENCES free_geo_articles(id) ON DELETE CASCADE,
      version_no  INT NOT NULL,
      title       VARCHAR(300) NOT NULL,
      summary     TEXT NOT NULL,
      keywords    JSONB NOT NULL DEFAULT '[]',
      body_md     TEXT NOT NULL,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE(article_id, version_no)
    )
  `)

  await query(`CREATE INDEX IF NOT EXISTS idx_free_geo_articles_user ON free_geo_articles(user_id)`)
  await query(`CREATE INDEX IF NOT EXISTS idx_free_geo_versions_article ON free_geo_article_versions(article_id)`)
}

export function mapFreeGeoArticle(row: Record<string, unknown>) {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    brandId: (row.brand_id as string) ?? undefined,
    brandName: row.brand_name as string,
    industry: row.industry as string,
    businessDescription: row.business_description as string,
    targetKeywords: (row.target_keywords as string[]) ?? [],

    articleTheme: (row.article_theme as string) ?? undefined,
    articleType: row.article_type as string,
    articleTone: (row.article_tone as string) ?? undefined,
    wordRange: row.word_range as string,

    publishPlatform: row.publish_platform as string,
    status: row.status as FreeGeoArticleStatus,
    generatedAt: row.generated_at ? String(row.generated_at) : undefined,
    lastEditedAt: row.last_edited_at ? String(row.last_edited_at) : undefined,
    latestVersionId: (row.latest_version_id as string) ?? undefined,
    latestTitle: (row.latest_title as string) ?? undefined,
    hermesTaskId: (row.hermes_task_id as string) ?? undefined,
    convertedTaskId: (row.converted_task_id as string) ?? undefined,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  }
}

export function mapFreeGeoArticleVersion(row: Record<string, unknown>) {
  return {
    id: row.id as string,
    articleId: row.article_id as string,
    versionNo: Number(row.version_no),
    title: row.title as string,
    summary: row.summary as string,
    keywords: (row.keywords as string[]) ?? [],
    bodyMarkdown: row.body_md as string,
    createdAt: String(row.created_at),
  }
}

export async function loadFreeGeoArticle(articleId: string, userId?: string) {
  const { rows } = await query(
    `SELECT * FROM free_geo_articles WHERE id = $1 ${userId ? 'AND user_id = $2' : ''}`,
    userId ? [articleId, userId] : [articleId],
  )
  if (!rows[0]) return null
  return mapFreeGeoArticle(rows[0] as Record<string, unknown>)
}

export async function loadFreeGeoArticleVersions(articleId: string) {
  const { rows } = await query(
    `SELECT * FROM free_geo_article_versions WHERE article_id = $1 ORDER BY version_no DESC, created_at DESC`,
    [articleId],
  )
  return rows.map((r) => mapFreeGeoArticleVersion(r as Record<string, unknown>))
}

export async function loadLatestFreeGeoArticleVersion(articleId: string) {
  const { rows } = await query(
    `SELECT v.* FROM free_geo_article_versions v
     WHERE v.article_id = $1
     ORDER BY v.version_no DESC, v.created_at DESC
     LIMIT 1`,
    [articleId],
  )
  return rows[0] ? mapFreeGeoArticleVersion(rows[0] as Record<string, unknown>) : null
}

export async function getNextVersionNo(articleId: string) {
  const { rows } = await query(
    `SELECT COALESCE(MAX(version_no),0) + 1 AS n FROM free_geo_article_versions WHERE article_id = $1`,
    [articleId],
  )
  return Number(rows[0]?.n ?? 1)
}

export { newId }

