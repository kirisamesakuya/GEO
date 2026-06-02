import type { Express, Request, Response } from 'express'
import { newId, query } from './db.js'
import { generateFreeArticle } from './generate-free-article.js'
import {
  ensureFreeArticleSchema,
  loadFreeArticleBundle,
  loadHermesTaskById,
  mapHermesClient,
  mapHermesPublishTask,
  mapPlatformAccount,
} from './free-article-schema.js'

type TaskStatus =
  | 'draft'
  | 'generating'
  | 'pending_confirm'
  | 'confirmed'
  | 'hermes_pending'
  | 'publishing'
  | 'published'
  | 'publish_failed'
  | 'accepted'
  | 'completed'
  | 'failed'
  | 'cancelled'

function userId(req: Request): string | null {
  return (req.headers['x-user-id'] as string) ?? null
}

async function setFreeArticleTaskStatus(taskId: string, status: TaskStatus) {
  await query(`UPDATE tasks SET status = $1 WHERE id = $2`, [status, taskId])
}

async function runArticleGeneration(taskId: string) {
  const bundle = await loadFreeArticleBundle(taskId)
  if (!bundle) return

  const brand = await query(`SELECT * FROM brands WHERE id = $1`, [bundle.task.brandId])
  const b = brand.rows[0] as Record<string, unknown> | undefined
  if (!b) {
    await query(`UPDATE free_article_details SET generate_error = $1 WHERE task_id = $2`, [
      '品牌资料不存在',
      taskId,
    ])
    await setFreeArticleTaskStatus(taskId, 'failed')
    return
  }

  try {
    const generated = await generateFreeArticle({
      brandName: b.name as string,
      industry: b.industry as string,
      businessDescription: b.business_description as string,
      topic: bundle.article.topic,
      keywords: bundle.article.keywords,
      style: bundle.article.style,
      city: (b.city as string) ?? undefined,
      competitors: (b.competitors as string) ?? undefined,
    })
    await query(
      `UPDATE free_article_details SET article_title = $1, article_body = $2, generate_error = NULL WHERE task_id = $3`,
      [generated.title, generated.body, taskId],
    )
    await query(`UPDATE tasks SET title = $1 WHERE id = $2`, [generated.title, taskId])
    await setFreeArticleTaskStatus(taskId, 'pending_confirm')
  } catch (e) {
    const msg = e instanceof Error ? e.message : '生成失败'
    await query(`UPDATE free_article_details SET generate_error = $1 WHERE task_id = $2`, [
      msg,
      taskId,
    ])
    await setFreeArticleTaskStatus(taskId, 'failed')
  }
}

export async function registerFreeArticleRoutes(app: Express) {
  await ensureFreeArticleSchema()

  app.get('/api/platform-accounts', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const { rows } = await query(
      `SELECT * FROM platform_accounts WHERE publisher_id = $1 AND status = 'active' ORDER BY created_at`,
      [uid],
    )
    res.json(rows.map((r) => mapPlatformAccount(r as Record<string, unknown>)))
  })

  app.post('/api/platform-accounts', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const b = req.body as { platform: string; accountName: string; accountLabel?: string }
    const id = newId('pa')
    await query(
      `INSERT INTO platform_accounts (id, publisher_id, platform, account_name, account_label) VALUES ($1,$2,$3,$4,$5)`,
      [id, uid, b.platform, b.accountName, b.accountLabel ?? null],
    )
    const row = await query(`SELECT * FROM platform_accounts WHERE id = $1`, [id])
    res.status(201).json(mapPlatformAccount(row.rows[0] as Record<string, unknown>))
  })

  app.post('/api/free-articles', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const b = req.body as {
      brandId: string
      topic: string
      keywords?: string
      style?: string
      publishPlatform: string
      publishMode: 'immediate' | 'scheduled'
      publishAt?: string
      boundAccountId?: string
      acceptanceCriteria?: string[]
    }

    const brand = await query(`SELECT id FROM brands WHERE id = $1 AND publisher_id = $2`, [
      b.brandId,
      uid,
    ])
    if (!brand.rows[0]) {
      res.status(400).json({ error: '品牌不存在' })
      return
    }

    const taskId = newId('t')
    const publishAt =
      b.publishMode === 'immediate' ? new Date().toISOString() : (b.publishAt ?? new Date().toISOString())
    const dueDate = publishAt.slice(0, 10)

    await query(
      `INSERT INTO tasks (id, brand_id, publisher_id, type, title, description, budget, pricing_mode, due_date, scheduled_date, priority, status, acceptance_criteria)
       VALUES ($1,$2,$3,'free_article',$4,$5,0,'free',$6,$6,'P1','generating',$7)`,
      [
        taskId,
        b.brandId,
        uid,
        b.topic,
        b.topic,
        dueDate,
        JSON.stringify(b.acceptanceCriteria ?? ['发布链接可访问', '截图或链接回传']),
      ],
    )

    await query(
      `INSERT INTO free_article_details (task_id, topic, keywords, style, publish_platform, publish_mode, publish_at, bound_account_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        taskId,
        b.topic,
        b.keywords ?? null,
        b.style ?? null,
        b.publishPlatform,
        b.publishMode,
        publishAt,
        b.boundAccountId ?? null,
      ],
    )

    void runArticleGeneration(taskId)

    const bundle = await loadFreeArticleBundle(taskId)
    res.status(201).json(bundle)
  })

  app.get('/api/free-articles/:taskId', async (req, res) => {
    const uid = userId(req)
    const bundle = await loadFreeArticleBundle(req.params.taskId)
    if (!bundle) {
      res.status(404).json({ error: '免费文章任务不存在' })
      return
    }
    if (uid && bundle.task.publisherId !== uid) {
      const admin = await query(`SELECT role FROM users WHERE id = $1`, [uid])
      if (admin.rows[0]?.role !== 'platform_admin') {
        res.status(403).json({ error: '无权访问' })
        return
      }
    }
    res.json(bundle)
  })

  app.patch('/api/free-articles/:taskId', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const bundle = await loadFreeArticleBundle(req.params.taskId)
    if (!bundle || bundle.task.publisherId !== uid) {
      res.status(404).json({ error: '任务不存在' })
      return
    }
    if (!['pending_confirm', 'confirmed', 'publish_failed'].includes(bundle.task.status)) {
      res.status(400).json({ error: '当前状态不可编辑' })
      return
    }

    const b = req.body as {
      articleTitle?: string
      articleBody?: string
      publishPlatform?: string
      publishMode?: 'immediate' | 'scheduled'
      publishAt?: string
      boundAccountId?: string
    }

    await query(
      `UPDATE free_article_details SET
         article_title = COALESCE($1, article_title),
         article_body = COALESCE($2, article_body),
         publish_platform = COALESCE($3, publish_platform),
         publish_mode = COALESCE($4, publish_mode),
         publish_at = COALESCE($5, publish_at),
         bound_account_id = COALESCE($6, bound_account_id)
       WHERE task_id = $7`,
      [
        b.articleTitle ?? null,
        b.articleBody ?? null,
        b.publishPlatform ?? null,
        b.publishMode ?? null,
        b.publishAt ?? null,
        b.boundAccountId ?? null,
        req.params.taskId,
      ],
    )
    if (b.articleTitle) {
      await query(`UPDATE tasks SET title = $1 WHERE id = $2`, [b.articleTitle, req.params.taskId])
    }
    res.json(await loadFreeArticleBundle(req.params.taskId))
  })

  app.post('/api/free-articles/:taskId/regenerate', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const bundle = await loadFreeArticleBundle(req.params.taskId)
    if (!bundle || bundle.task.publisherId !== uid) {
      res.status(404).json({ error: '任务不存在' })
      return
    }
    await setFreeArticleTaskStatus(req.params.taskId, 'generating')
    void runArticleGeneration(req.params.taskId)
    res.json(await loadFreeArticleBundle(req.params.taskId))
  })

  app.post('/api/free-articles/:taskId/confirm', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const bundle = await loadFreeArticleBundle(req.params.taskId)
    if (!bundle || bundle.task.publisherId !== uid) {
      res.status(404).json({ error: '任务不存在' })
      return
    }
    if (bundle.task.status !== 'pending_confirm') {
      res.status(400).json({ error: '仅待确认状态可确认文章' })
      return
    }
    if (!bundle.article.articleTitle?.trim() || !bundle.article.articleBody?.trim()) {
      res.status(400).json({ error: '文章标题与正文不能为空' })
      return
    }

    const b = req.body as {
      boundAccountId: string
      publishPlatform?: string
      publishMode?: 'immediate' | 'scheduled'
      publishAt?: string
    }

    const acc = await query(
      `SELECT id FROM platform_accounts WHERE id = $1 AND publisher_id = $2 AND status = 'active'`,
      [b.boundAccountId, uid],
    )
    if (!acc.rows[0]) {
      res.status(400).json({ error: '请选择有效的绑定账号' })
      return
    }

    await query(
      `UPDATE free_article_details SET
         bound_account_id = $1,
         publish_platform = COALESCE($2, publish_platform),
         publish_mode = COALESCE($3, publish_mode),
         publish_at = COALESCE($4, publish_at),
         confirmed_at = NOW()
       WHERE task_id = $5`,
      [
        b.boundAccountId,
        b.publishPlatform ?? null,
        b.publishMode ?? null,
        b.publishAt ?? null,
        req.params.taskId,
      ],
    )
    await setFreeArticleTaskStatus(req.params.taskId, 'confirmed')
    res.json(await loadFreeArticleBundle(req.params.taskId))
  })

  app.post('/api/free-articles/:taskId/hermes', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const bundle = await loadFreeArticleBundle(req.params.taskId)
    if (!bundle || bundle.task.publisherId !== uid) {
      res.status(404).json({ error: '任务不存在' })
      return
    }
    if (!['confirmed', 'publish_failed'].includes(bundle.task.status)) {
      res.status(400).json({ error: '请先确认文章后再创建发布任务' })
      return
    }
    if (!bundle.article.boundAccountId) {
      res.status(400).json({ error: '未绑定发布账号' })
      return
    }

    const hermesId = newId('hp')
    const scheduledAt = bundle.article.publishAt ?? new Date().toISOString()
    await query(
      `INSERT INTO hermes_publish_tasks (id, task_id, account_id, status, scheduled_at)
       VALUES ($1,$2,$3,'pending',$4)`,
      [hermesId, req.params.taskId, bundle.article.boundAccountId, scheduledAt],
    )
    await setFreeArticleTaskStatus(req.params.taskId, 'hermes_pending')

    const job = await loadHermesTaskById(hermesId)
    res.status(201).json(job)
  })

  app.post('/api/free-articles/:taskId/accept', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const bundle = await loadFreeArticleBundle(req.params.taskId)
    if (!bundle || bundle.task.publisherId !== uid) {
      res.status(404).json({ error: '任务不存在' })
      return
    }
    if (bundle.task.status !== 'published') {
      res.status(400).json({ error: '发布成功后方可验收' })
      return
    }
    await setFreeArticleTaskStatus(req.params.taskId, 'accepted')
    await setFreeArticleTaskStatus(req.params.taskId, 'completed')
    res.json(await loadFreeArticleBundle(req.params.taskId))
  })

  app.get('/api/hermes/clients', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const user = await query(`SELECT role FROM users WHERE id = $1`, [uid])
    const isAdmin = user.rows[0]?.role === 'platform_admin'
    const { rows } = isAdmin
      ? await query(`SELECT * FROM hermes_clients ORDER BY last_seen_at DESC NULLS LAST`)
      : await query(`SELECT * FROM hermes_clients WHERE publisher_id = $1`, [uid])
    res.json(rows.map((r) => mapHermesClient(r as Record<string, unknown>)))
  })

  app.get('/api/hermes/tasks', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const user = await query(`SELECT role FROM users WHERE id = $1`, [uid])
    const isAdmin = user.rows[0]?.role === 'platform_admin'
    const status = req.query.status as string | undefined

    let sql = `
      SELECT h.*, pa.platform, pa.account_name, t.title AS task_title, b.name AS brand_name, u.display_name AS publisher_name
      FROM hermes_publish_tasks h
      JOIN platform_accounts pa ON pa.id = h.account_id
      JOIN tasks t ON t.id = h.task_id
      JOIN brands b ON b.id = t.brand_id
      JOIN users u ON u.id = t.publisher_id
    `
    const params: unknown[] = []
    const clauses: string[] = []
    if (!isAdmin) {
      params.push(uid)
      clauses.push(`t.publisher_id = $${params.length}`)
    }
    if (status && status !== 'all') {
      params.push(status)
      clauses.push(`h.status = $${params.length}`)
    }
    if (clauses.length) sql += ` WHERE ${clauses.join(' AND ')}`
    sql += ` ORDER BY h.created_at DESC`

    const { rows } = await query(sql, params)
    res.json(
      rows.map((r) => {
        const row = r as Record<string, unknown>
        return mapHermesPublishTask(row, {
          platform: row.platform as string,
          accountName: row.account_name as string,
          taskTitle: row.task_title as string,
          brandName: row.brand_name as string,
          publisherName: row.publisher_name as string,
        })
      }),
    )
  })

  app.post('/api/hermes/tasks/:id/retry', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const job = await loadHermesTaskById(req.params.id)
    if (!job) {
      res.status(404).json({ error: 'Hermes 任务不存在' })
      return
    }
    const task = await query(`SELECT publisher_id, status FROM tasks WHERE id = $1`, [job.taskId])
    const user = await query(`SELECT role FROM users WHERE id = $1`, [uid])
    const isAdmin = user.rows[0]?.role === 'platform_admin'
    if (task.rows[0]?.publisher_id !== uid && !isAdmin) {
      res.status(403).json({ error: '无权操作' })
      return
    }

    const newId2 = newId('hp')
    await query(
      `INSERT INTO hermes_publish_tasks (id, task_id, account_id, status, scheduled_at)
       SELECT $1, task_id, account_id, 'pending', scheduled_at FROM hermes_publish_tasks WHERE id = $2`,
      [newId2, req.params.id],
    )
    await setFreeArticleTaskStatus(job.taskId, 'hermes_pending')
    res.status(201).json(await loadHermesTaskById(newId2))
  })

  /** Hermes 客户端 / 演示：拉取待执行任务 */
  app.get('/api/hermes/poll', async (req, res) => {
    const { rows } = await query(
      `SELECT h.*, pa.platform, pa.account_name, t.title AS task_title, f.article_title, f.article_body, f.publish_platform
       FROM hermes_publish_tasks h
       JOIN platform_accounts pa ON pa.id = h.account_id
       JOIN tasks t ON t.id = h.task_id
       JOIN free_article_details f ON f.task_id = t.id
       WHERE h.status = 'pending' AND h.scheduled_at <= NOW()
       ORDER BY h.scheduled_at
       LIMIT 10`,
    )
    res.json(
      rows.map((r) => {
        const row = r as Record<string, unknown>
        return {
          id: row.id,
          taskId: row.task_id,
          platform: row.platform,
          publishPlatform: row.publish_platform,
          accountName: row.account_name,
          title: row.article_title ?? row.task_title,
          body: row.article_body,
          scheduledAt: row.scheduled_at,
        }
      }),
    )
  })

  /** Hermes 回传发布结果 */
  app.post('/api/hermes/tasks/:id/callback', async (req, res) => {
    const b = req.body as {
      success: boolean
      publishedUrl?: string
      screenshotUrl?: string
      errorMessage?: string
      errorStage?: string
    }
    const job = await loadHermesTaskById(req.params.id)
    if (!job) {
      res.status(404).json({ error: 'Hermes 任务不存在' })
      return
    }

    if (b.success) {
      if (!b.publishedUrl && !b.screenshotUrl) {
        res.status(400).json({ error: '成功回传必须包含链接或截图' })
        return
      }
      await query(
        `UPDATE hermes_publish_tasks SET status = 'success', published_url = $1, screenshot_url = $2, executed_at = NOW(), error_message = NULL, error_stage = NULL WHERE id = $3`,
        [b.publishedUrl ?? null, b.screenshotUrl ?? null, req.params.id],
      )
      await setFreeArticleTaskStatus(job.taskId, 'published')
    } else {
      await query(
        `UPDATE hermes_publish_tasks SET status = 'failed', error_message = $1, error_stage = $2, executed_at = NOW() WHERE id = $3`,
        [b.errorMessage ?? '发布失败', b.errorStage ?? 'publish', req.params.id],
      )
      await setFreeArticleTaskStatus(job.taskId, 'publish_failed')
    }

    res.json(await loadHermesTaskById(req.params.id))
  })

  /** 演示：模拟 Hermes 执行 pending 任务 */
  app.post('/api/hermes/tasks/:id/demo/execute', async (req, res: Response) => {
    const job = await loadHermesTaskById(req.params.id)
    if (!job) {
      res.status(404).json({ error: 'Hermes 任务不存在' })
      return
    }
    await query(`UPDATE hermes_publish_tasks SET status = 'executing' WHERE id = $1`, [req.params.id])
    await setFreeArticleTaskStatus(job.taskId, 'publishing')

    const fail = req.body?.fail === true
    if (fail) {
      await query(
        `UPDATE hermes_publish_tasks SET status = 'failed', error_message = $1, error_stage = 'login', executed_at = NOW() WHERE id = $2`,
        ['账号登录态失效，请重新授权 Hermes 客户端', req.params.id],
      )
      await setFreeArticleTaskStatus(job.taskId, 'publish_failed')
    } else {
      const url = `https://example.com/published/${job.taskId}/${Date.now()}`
      await query(
        `UPDATE hermes_publish_tasks SET status = 'success', published_url = $1, screenshot_url = $2, executed_at = NOW() WHERE id = $3`,
        [url, 'https://picsum.photos/seed/hermes/800/450', req.params.id],
      )
      await setFreeArticleTaskStatus(job.taskId, 'published')
    }

    res.json(await loadHermesTaskById(req.params.id))
  })

  app.post('/api/hermes/clients/:id/heartbeat', async (req, res) => {
    await query(
      `UPDATE hermes_clients SET status = 'online', last_seen_at = NOW() WHERE id = $1`,
      [req.params.id],
    )
    res.json({ ok: true })
  })
}
