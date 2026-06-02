import type { Express, Request } from 'express'
import { query, newId } from './db.js'
import {
  ensureFreeGeoArticleSchema,
  loadFreeGeoArticle,
  loadFreeGeoArticleVersions,
  loadLatestFreeGeoArticleVersion,
  getNextVersionNo,
  mapFreeGeoArticle,
} from './free-geo-article-schema.js'
import { generateFreeGeoArticle } from './generate-free-geo-article.js'
import { ensureFreeArticleSchema } from './free-article-schema.js'

type FreeGeoArticleCreateBody = {
  brandId?: string
  brandName?: string
  industry: string
  businessDescription: string
  targetKeywords?: string[]
  articleTheme?: string
  articleType: string
  articleTone?: string
  wordRange: string
  publishPlatform: string
}

function userId(req: Request): string | null {
  return (req.headers['x-user-id'] as string) ?? null
}

async function isPlatformAdmin(uid: string) {
  const r = await query(`SELECT role FROM users WHERE id = $1`, [uid])
  return r.rows[0]?.role === 'platform_admin'
}

async function loadFreeGeoArticleDetail(articleId: string, uid: string) {
  const article = await loadFreeGeoArticle(articleId, uid)
  if (!article) return null
  const versions = await loadFreeGeoArticleVersions(articleId)
  const latest = versions[0] ?? null
  let hermesTask: { status: string; publishedUrl?: string; screenshotUrl?: string; errorMessage?: string; errorStage?: string } | null =
    null
  if (article.hermesTaskId) {
    const { rows } = await query(
      `SELECT status, published_url, screenshot_url, error_message, error_stage
       FROM hermes_publish_tasks
       WHERE task_id = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [article.hermesTaskId],
    )
    if (rows[0]) {
      hermesTask = {
        status: rows[0].status as string,
        publishedUrl: rows[0].published_url as string | undefined,
        screenshotUrl: rows[0].screenshot_url as string | undefined,
        errorMessage: rows[0].error_message as string | undefined,
        errorStage: rows[0].error_stage as string | undefined,
      }
    }
  }
  return { article, versions, latest, hermesTask }
}

async function runFreeGeoArticleGeneration(articleId: string) {
  const { rows } = await query(`SELECT * FROM free_geo_articles WHERE id = $1`, [articleId])
  const articleRow = rows[0] as Record<string, unknown> | undefined
  if (!articleRow) return

  try {
    const nextVersionNo = await getNextVersionNo(articleId)
    const input = {
      brandName: articleRow.brand_name as string,
      industry: articleRow.industry as string,
      businessDescription: articleRow.business_description as string,
      targetKeywords: (articleRow.target_keywords as string[]) ?? [],
      articleTheme: (articleRow.article_theme as string) ?? undefined,
      articleType: articleRow.article_type as string,
      articleTone: (articleRow.article_tone as string) ?? undefined,
      wordRange: articleRow.word_range as string,
      publishPlatform: articleRow.publish_platform as string,
    }
    const generated = await generateFreeGeoArticle(input)

    const vId = newId('fga_v')
    await query(
      `INSERT INTO free_geo_article_versions (id, article_id, version_no, title, summary, keywords, body_md)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [vId, articleId, nextVersionNo, generated.title, generated.summary, JSON.stringify(generated.keywords), generated.bodyMarkdown],
    )

    await query(
      `UPDATE free_geo_articles SET
         status = 'generated',
         generated_at = COALESCE(generated_at, NOW()),
         latest_version_id = $1,
         updated_at = NOW()
       WHERE id = $2`,
      [vId, articleId],
    )
  } catch {
    await query(
      `UPDATE free_geo_articles SET status = 'failed', updated_at = NOW() WHERE id = $1`,
      [articleId],
    )
  }
}

export async function registerFreeGeoArticleRoutes(app: Express) {
  await ensureFreeGeoArticleSchema()
  await ensureFreeArticleSchema()

  app.get('/api/free-geo-articles', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const admin = await isPlatformAdmin(uid)
    const status = req.query.status as string | undefined
    const where: string[] = []
    const params: unknown[] = []
    if (!admin) {
      where.push(`user_id = $${params.length + 1}`)
      params.push(uid)
    }
    if (status) {
      where.push(`status = $${params.length + 1}`)
      params.push(status)
    }
    const sql = `
      SELECT a.*, v.title AS latest_title
      FROM free_geo_articles a
      LEFT JOIN free_geo_article_versions v ON v.id = a.latest_version_id
      ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      ORDER BY a.created_at DESC
      LIMIT 200
    `
    const { rows } = await query(sql, params)
    res.json(rows.map((r) => mapFreeGeoArticle(r as Record<string, unknown>)))
  })

  app.post('/api/free-geo-articles', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const b = req.body as FreeGeoArticleCreateBody

    const brandId = b.brandId?.trim() || undefined
    const brandName = b.brandId ? undefined : b.brandName?.trim()
    const manualBrandName = brandName ?? b.brandName?.trim() ?? ''

    if (!b.industry?.trim()) {
      res.status(400).json({ error: '行业不能为空' })
      return
    }
    if (!b.businessDescription?.trim()) {
      res.status(400).json({ error: '主营业务不能为空' })
      return
    }
    if (!b.articleType?.trim()) {
      res.status(400).json({ error: '文章类型不能为空' })
      return
    }
    if (!b.wordRange?.trim()) {
      res.status(400).json({ error: '字数范围不能为空' })
      return
    }
    if (!b.publishPlatform?.trim()) {
      res.status(400).json({ error: '发布平台不能为空' })
      return
    }

    let finalBrandName = manualBrandName
    if (brandId) {
      const brand = await query(`SELECT id, name FROM brands WHERE id = $1 AND publisher_id = $2`, [
        brandId,
        uid,
      ])
      if (!brand.rows[0]) {
        res.status(400).json({ error: '品牌不存在' })
        return
      }
      finalBrandName = brand.rows[0].name as string
    }
    if (!finalBrandName?.trim()) {
      res.status(400).json({ error: '品牌名称不能为空（未选择品牌时必填）' })
      return
    }

    const id = newId('fga')
    const targetKeywords = Array.isArray(b.targetKeywords) ? b.targetKeywords : []
    const status = 'generating'

    await query(
      `INSERT INTO free_geo_articles (
        id, user_id, brand_id, brand_name, industry, business_description, target_keywords,
        article_theme, article_type, article_tone, word_range, publish_platform, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [
        id,
        uid,
        brandId ?? null,
        finalBrandName,
        b.industry.trim(),
        b.businessDescription.trim(),
        JSON.stringify(targetKeywords),
        b.articleTheme?.trim() || null,
        b.articleType.trim(),
        b.articleTone?.trim() || null,
        b.wordRange.trim(),
        b.publishPlatform.trim(),
        status,
      ],
    )

    // fire and forget
    void runFreeGeoArticleGeneration(id)
    res.status(201).json(await loadFreeGeoArticle(id, uid))
  })

  app.get('/api/free-geo-articles/:id', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const admin = await isPlatformAdmin(uid)
    if (!admin) {
      const detail = await loadFreeGeoArticleDetail(req.params.id, uid)
      if (!detail) {
        res.status(404).json({ error: '免费 GEO 文章不存在' })
        return
      }
      res.json(detail)
      return
    }

    // admin mode: no user constraint
    const { rows } = await query(`SELECT * FROM free_geo_articles WHERE id = $1`, [req.params.id])
    if (!rows[0]) {
      res.status(404).json({ error: '免费 GEO 文章不存在' })
      return
    }
    const article = mapFreeGeoArticle(rows[0] as Record<string, unknown>)
    const versions = await loadFreeGeoArticleVersions(req.params.id)
    let hermesTask = null
    if (article.hermesTaskId) {
      const { rows: hermesRows } = await query(
        `SELECT status, published_url, screenshot_url, error_message, error_stage
         FROM hermes_publish_tasks
         WHERE task_id = $1
         ORDER BY created_at DESC
         LIMIT 1`,
        [article.hermesTaskId],
      )
      if (hermesRows[0]) {
        hermesTask = {
          status: hermesRows[0].status as string,
          publishedUrl: hermesRows[0].published_url as string | undefined,
          screenshotUrl: hermesRows[0].screenshot_url as string | undefined,
          errorMessage: hermesRows[0].error_message as string | undefined,
          errorStage: hermesRows[0].error_stage as string | undefined,
        }
      }
    }
    res.json({ article, versions, latest: versions[0] ?? null, hermesTask })
  })

  app.post('/api/free-geo-articles/:id/generate', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const article = await loadFreeGeoArticle(req.params.id, uid)
    if (!article) {
      res.status(404).json({ error: '免费 GEO 文章不存在' })
      return
    }
    await query(
      `UPDATE free_geo_articles SET status = 'generating', updated_at = NOW() WHERE id = $1`,
      [req.params.id],
    )
    void runFreeGeoArticleGeneration(req.params.id)
    res.json(await loadFreeGeoArticle(req.params.id, uid))
  })

  app.post('/api/free-geo-articles/:id/save', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const article = await loadFreeGeoArticle(req.params.id, uid)
    if (!article) {
      res.status(404).json({ error: '免费 GEO 文章不存在' })
      return
    }
    const b = req.body as { title: string; bodyMarkdown: string; summary?: string; keywords?: string[] }
    if (!b.title?.trim()) {
      res.status(400).json({ error: '标题不能为空' })
      return
    }
    if (!b.bodyMarkdown?.trim()) {
      res.status(400).json({ error: '正文不能为空' })
      return
    }
    const nextVersionNo = await getNextVersionNo(req.params.id)
    const vId = newId('fga_v')

    await query(
      `INSERT INTO free_geo_article_versions (id, article_id, version_no, title, summary, keywords, body_md)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [
        vId,
        req.params.id,
        nextVersionNo,
        b.title.trim(),
        b.summary?.trim() || '用户编辑版本',
        JSON.stringify(b.keywords ?? []),
        b.bodyMarkdown,
      ],
    )

    await query(
      `UPDATE free_geo_articles SET
         status = 'saved',
         last_edited_at = NOW(),
         latest_version_id = $1,
         updated_at = NOW()
       WHERE id = $2`,
      [vId, req.params.id],
    )
    const detail = await loadFreeGeoArticleDetail(req.params.id, uid)
    res.json(detail)
  })

  app.get('/api/free-geo-articles/:id/download', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const article = await loadFreeGeoArticle(req.params.id, uid)
    if (!article) {
      res.status(404).json({ error: '免费 GEO 文章不存在' })
      return
    }
    const format = (req.query.format as string | undefined) ?? 'md'
    const latest = await loadLatestFreeGeoArticleVersion(req.params.id)
    if (!latest) {
      res.status(404).json({ error: '暂无可下载内容' })
      return
    }

    const safeTitle = latest.title.replace(/[\\/:*?"<>|]/g, '-').slice(0, 60)
    if (format === 'doc') {
      const html = `<!doctype html>
<html><head><meta charset="utf-8"><title>${safeTitle}</title></head>
<body>
  <h1>${safeTitle}</h1>
  <p>${latest.summary}</p>
  <pre style="white-space: pre-wrap; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace;">
${latest.bodyMarkdown}
  </pre>
</body></html>`
      res.setHeader('Content-Type', 'application/msword; charset=utf-8')
      res.setHeader('Content-Disposition', `attachment; filename="${safeTitle}.doc"`)
      res.send(html)
      return
    }

    res.setHeader('Content-Type', 'text/markdown; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="${safeTitle}.md"`)
    res.send(latest.bodyMarkdown)
  })

  app.post('/api/free-geo-articles/:id/schedule-publish', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const article = await loadFreeGeoArticle(req.params.id, uid)
    if (!article) {
      res.status(404).json({ error: '免费 GEO 文章不存在' })
      return
    }
    if (!article.brandId) {
      res.status(400).json({ error: '未绑定品牌，需先选择品牌后再发起定时发布' })
      return
    }
    if (!article.latestVersionId && article.status !== 'generated' && article.status !== 'saved' && article.status !== 'edited') {
      res.status(400).json({ error: '请先生成并保存文章版本' })
      return
    }
    const latest = await loadLatestFreeGeoArticleVersion(req.params.id)
    if (!latest) {
      res.status(404).json({ error: '暂无内容可发布' })
      return
    }

    const b = req.body as { boundAccountId: string; publishAt?: string }
    const accId = b.boundAccountId
    if (!accId?.trim()) {
      res.status(400).json({ error: '请选择有效的绑定账号' })
      return
    }
    // ensure platform account belongs to current user
    const acc = await query(
      `SELECT id, platform FROM platform_accounts WHERE id = $1 AND publisher_id = $2 AND status = 'active'`,
      [accId, uid],
    )
    if (!acc.rows[0]) {
      res.status(400).json({ error: '请选择有效的绑定账号' })
      return
    }

    const publishAt = b.publishAt ? new Date(b.publishAt).toISOString() : new Date().toISOString()
    const dueDate = publishAt.slice(0, 10)

    const tId = newId('t')
    await query(
      `INSERT INTO tasks (
        id, brand_id, publisher_id, type, title, description,
        budget, pricing_mode, due_date, scheduled_date, priority, status, acceptance_criteria, geo_analysis_id
      ) VALUES ($1,$2,$3,'free_geo_article',$4,$5,0,'free',$6,$6,'P1','hermes_pending', '[]'::jsonb, NULL)`,
      [tId, article.brandId, uid, latest.title, latest.summary, dueDate],
    )

    const keywordsText = latest.keywords?.length ? latest.keywords.join(',') : null
    await query(
      `INSERT INTO free_article_details (
        task_id, topic, keywords, style, publish_platform, publish_mode, publish_at, bound_account_id,
        article_title, article_body, generate_error, confirmed_at
      ) VALUES ($1,$2,$3,$4,$5,'scheduled',$6,$7,$8,$9,$10,NULL)`,
      [
        tId,
        article.articleType ?? article.industry,
        keywordsText,
        article.articleTone ?? null,
        article.publishPlatform,
        publishAt,
        accId,
        latest.title,
        latest.bodyMarkdown,
        null,
      ],
    )

    const hermesId = newId('hp')
    await query(
      `INSERT INTO hermes_publish_tasks (id, task_id, account_id, status, scheduled_at)
       VALUES ($1,$2,$3,'pending',$4)`,
      [hermesId, tId, accId, publishAt],
    )

    await query(`UPDATE tasks SET status = 'hermes_pending' WHERE id = $1`, [tId])

    await query(
      `UPDATE free_geo_articles SET
         status = 'pending_publish',
         hermes_task_id = $1,
         updated_at = NOW()
       WHERE id = $2`,
      [tId, req.params.id],
    )

    res.json(await loadFreeGeoArticle(req.params.id, uid))
  })

  app.post('/api/free-geo-articles/:id/convert-task', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const article = await loadFreeGeoArticle(req.params.id, uid)
    if (!article) {
      res.status(404).json({ error: '免费 GEO 文章不存在' })
      return
    }
    if (!article.brandId) {
      res.status(400).json({ error: '未绑定品牌，需先选择品牌后再转为正式任务' })
      return
    }
    const latest = await loadLatestFreeGeoArticleVersion(req.params.id)
    if (!latest) {
      res.status(404).json({ error: '暂无内容可转换' })
      return
    }

    const tId = newId('t')
    const dueDate = new Date().toISOString().slice(0, 10)
    const publishAt = new Date(Date.now() + 60 * 60 * 1000).toISOString()

    await query(
      `INSERT INTO tasks (
        id, brand_id, publisher_id, type, title, description,
        budget, pricing_mode, due_date, scheduled_date, priority, status, acceptance_criteria, geo_analysis_id
      ) VALUES ($1,$2,$3,'free_article',$4,$5,0,'free',$6,$6,'P1','pending_confirm',
        '["发布链接可访问","截图或链接回传"]'::jsonb, NULL)`,
      [tId, article.brandId, uid, latest.title, latest.summary, dueDate],
    )

    const keywordsText = latest.keywords?.length ? latest.keywords.join(',') : null
    await query(
      `INSERT INTO free_article_details (
        task_id, topic, keywords, style, publish_platform, publish_mode, publish_at, bound_account_id,
        article_title, article_body, generate_error, confirmed_at
      ) VALUES ($1,$2,$3,$4,$5,'scheduled',$6,NULL,$7,$8,NULL,NULL)`,
      [tId, latest.title, keywordsText, article.articleTone ?? null, article.publishPlatform, publishAt, latest.title, latest.bodyMarkdown],
    )

    await query(
      `UPDATE free_geo_articles SET
         status = 'converted_task',
         converted_task_id = $1,
         updated_at = NOW()
       WHERE id = $2`,
      [tId, req.params.id],
    )

    res.status(201).json({ taskId: tId })
  })
}

