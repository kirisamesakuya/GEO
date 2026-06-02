import type { Express, Request } from 'express'
import { query } from './db.js'
import { generateWebsitePreview } from './generate-website-preview.js'
import {
  ensureWebsiteOrderSchema,
  mapWebsiteOrder,
  newId,
} from './website-order-schema.js'

const MAX_MATERIAL_TEXT = 50_000
const MAX_FILE_DESC_BYTES = 5 * 1024 * 1024

const ORDER_SELECT = `
  SELECT o.*, b.name AS brand_name, pub.display_name AS publisher_name,
         adm.display_name AS assignee_name
  FROM website_orders o
  JOIN brands b ON b.id = o.brand_id
  JOIN users pub ON pub.id = o.publisher_id
  LEFT JOIN users adm ON adm.id = o.assignee_admin_id
`

function userId(req: Request): string | null {
  return (req.headers['x-user-id'] as string) ?? null
}

function sourceChannel(req: Request): string {
  return (req.headers['x-client-channel'] as string) ?? 'web'
}

async function isPlatformAdmin(uid: string) {
  const r = await query(`SELECT role FROM users WHERE id = $1`, [uid])
  return r.rows[0]?.role === 'platform_admin'
}

async function loadOrder(orderId: string, publisherId?: string) {
  const { rows } = await query(`${ORDER_SELECT} WHERE o.id = $1`, [orderId])
  if (!rows[0]) return null
  if (publisherId && rows[0].publisher_id !== publisherId) return null
  return mapWebsiteOrder(rows[0] as Record<string, unknown>)
}

async function loadOrderWithRevisions(orderId: string, publisherId?: string) {
  const order = await loadOrder(orderId, publisherId)
  if (!order) return null
  const revs = await query(
    `SELECT id, content, created_at FROM website_order_revisions WHERE order_id = $1 ORDER BY created_at`,
    [orderId],
  )
  return {
    ...order,
    revisions: revs.rows.map((r) => ({
      id: r.id as string,
      content: r.content as string,
      createdAt: String(r.created_at),
    })),
  }
}

async function runGeneration(orderId: string) {
  const { rows } = await query(
    `${ORDER_SELECT} WHERE o.id = $1`,
    [orderId],
  )
  const row = rows[0] as Record<string, unknown> | undefined
  if (!row) return

  const brand = await query(`SELECT * FROM brands WHERE id = $1`, [row.brand_id])
  const b = brand.rows[0] as Record<string, unknown> | undefined
  const materials = (row.materials as Record<string, unknown>) ?? {}

  try {
    const html = await generateWebsitePreview({
      brandName: (b?.name as string) ?? '品牌',
      industry: (b?.industry as string) ?? '',
      businessDescription: (b?.business_description as string) ?? '',
      pageType: row.page_type as string,
      pageGoal: row.page_goal as string,
      copyText: materials.copyText as string | undefined,
      contactInfo: materials.contactInfo as string | undefined,
      referenceUrl: materials.referenceUrl as string | undefined,
      city: (b?.city as string) ?? undefined,
    })
    const previewPath = `/api/website-orders/${orderId}/preview`
    await query(
      `UPDATE website_orders SET preview_html = $1, preview_url = $2, status = 'pending_confirm',
       generate_error = NULL, preview_confirmed_at = NULL, updated_at = NOW() WHERE id = $3`,
      [html, previewPath, orderId],
    )
  } catch (e) {
    const msg = e instanceof Error ? e.message : '生成失败'
    await query(
      `UPDATE website_orders SET status = 'generate_failed', generate_error = $1, updated_at = NOW() WHERE id = $2`,
      [msg, orderId],
    )
  }
}

async function seedDemoWebsiteOrders() {
  const { rows } = await query(`SELECT id FROM brands WHERE publisher_id = 'u1' ORDER BY created_at LIMIT 1`)
  const brandId = rows[0]?.id as string | undefined
  if (!brandId) return

  const demoOrders: Array<{
    id: string
    pageType: string
    pageGoal: string
    status: string
    assigneeAdminId?: string
    materials: Record<string, unknown>
    deployRequirements?: Record<string, unknown>
    deployedUrl?: string
    deployScreenshotUrl?: string
    deliveryNote?: string
  }> = [
    {
      id: 'wo_demo_1',
      pageType: 'landing',
      pageGoal: '新客预约转化',
      status: 'deploy_requested',
      assigneeAdminId: 'u3',
      materials: {
        copyText: '主打隐形矫正与数字化种植，突出医生资历与案例展示。',
        referenceUrl: 'https://example.com/dental-landing',
        contactInfo: '400-800-1234',
        channel: 'web',
      },
      deployRequirements: {
        domain: 'campaign.nj-dental-demo.com',
        environment: 'prod',
        deadline: '2026-06-12',
        notes: '优先移动端首屏加载速度',
      },
    },
    {
      id: 'wo_demo_2',
      pageType: 'brand_site',
      pageGoal: '品牌展示与线索收集',
      status: 'internal_processing',
      assigneeAdminId: 'u3',
      materials: {
        copyText: '官网改版，保留案例库、FAQ 与预约入口，补充资质背书。',
        contactInfo: '南京市玄武区示例路 88 号',
        channel: 'web',
      },
      deployRequirements: {
        domain: 'www.nj-dental-demo.com',
        environment: 'staging',
        notes: '先灰度验证表单收集流程',
      },
      deliveryNote: '已完成预发环境联调，等待 DNS 切换窗口。',
    },
    {
      id: 'wo_demo_3',
      pageType: 'campaign',
      pageGoal: '活动页上线并待商家验收',
      status: 'acceptance_pending',
      assigneeAdminId: 'u3',
      materials: {
        copyText: '暑期矫正活动页，强调限时优惠与预约回访机制。',
        referenceUrl: 'https://example.com/summer-campaign',
        channel: 'web',
      },
      deployRequirements: {
        domain: 'summer.nj-dental-demo.com',
        environment: 'prod',
      },
      deployedUrl: 'https://summer.nj-dental-demo.com',
      deployScreenshotUrl: 'https://images.example.com/website/summer-home.png',
      deliveryNote: '活动页已上线，请商家确认文案与表单字段。',
    },
  ]

  for (const order of demoOrders) {
    await query(
      `INSERT INTO website_orders (
        id, brand_id, publisher_id, assignee_admin_id, page_type, page_goal, status, materials,
        deploy_requirements, deployed_url, deploy_screenshot_url, delivery_note, created_at, updated_at
      )
      VALUES ($1,$2,'u1',$3,$4,$5,$6,$7,$8,$9,$10,$11,NOW() - INTERVAL '2 days',NOW() - INTERVAL '2 hours')
      ON CONFLICT (id) DO NOTHING`,
      [
        order.id,
        brandId,
        order.assigneeAdminId ?? null,
        order.pageType,
        order.pageGoal,
        order.status,
        JSON.stringify(order.materials ?? {}),
        JSON.stringify(order.deployRequirements ?? {}),
        order.deployedUrl ?? null,
        order.deployScreenshotUrl ?? null,
        order.deliveryNote ?? null,
      ],
    )
  }

  await query(
    `INSERT INTO website_order_revisions (id, order_id, content, created_at)
     VALUES ('wor_demo_1','wo_demo_2','表单中预约电话字段需改为必填，并在页脚补充营业时间。',NOW() - INTERVAL '26 hours')
     ON CONFLICT (id) DO NOTHING`,
  )
}

export async function registerWebsiteOrderRoutes(app: Express) {
  await ensureWebsiteOrderSchema()
  await seedDemoWebsiteOrders()

  app.get('/api/website-orders', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const admin = await isPlatformAdmin(uid)
    const { rows } = admin
      ? await query(`${ORDER_SELECT} ORDER BY o.updated_at DESC`)
      : await query(`${ORDER_SELECT} WHERE o.publisher_id = $1 ORDER BY o.updated_at DESC`, [uid])
    res.json(rows.map((r) => mapWebsiteOrder(r as Record<string, unknown>)))
  })

  app.get('/api/website-orders/:id', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const admin = await isPlatformAdmin(uid)
    const order = await loadOrderWithRevisions(req.params.id, admin ? undefined : uid)
    if (!order) {
      res.status(404).json({ error: '订单不存在' })
      return
    }
    res.json(order)
  })

  app.get('/api/website-orders/:id/preview', async (req, res) => {
    const { rows } = await query(`SELECT preview_html, status FROM website_orders WHERE id = $1`, [
      req.params.id,
    ])
    if (!rows[0]?.preview_html) {
      res.status(404).send('预览不存在')
      return
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.send(rows[0].preview_html as string)
  })

  app.post('/api/website-orders', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const b = req.body as {
      brandId: string
      pageType: string
      pageGoal: string
      materials?: Record<string, unknown>
      generate?: boolean
    }
    const brand = await query(`SELECT id FROM brands WHERE id = $1 AND publisher_id = $2`, [
      b.brandId,
      uid,
    ])
    if (!brand.rows[0]) {
      res.status(400).json({ error: '品牌不存在' })
      return
    }
    const id = newId('wo')
    const status = b.materials && Object.keys(b.materials).length > 0 ? 'material_submitted' : 'draft'
    await query(
      `INSERT INTO website_orders (id, brand_id, publisher_id, page_type, page_goal, status, materials)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [id, b.brandId, uid, b.pageType, b.pageGoal, status, JSON.stringify(b.materials ?? {})],
    )
    if (b.generate !== false && status === 'material_submitted') {
      await query(`UPDATE website_orders SET status = 'ai_generating' WHERE id = $1`, [id])
      void runGeneration(id)
    }
    res.status(201).json(await loadOrder(id, uid))
  })

  app.post('/api/website-orders/:id/materials', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const order = await loadOrder(req.params.id, uid)
    if (!order) {
      res.status(404).json({ error: '订单不存在' })
      return
    }
    const b = req.body as {
      copyText?: string
      referenceUrl?: string
      contactInfo?: string
      fileName?: string
      fileSize?: number
      autoGenerate?: boolean
    }

    if (b.copyText && b.copyText.length > MAX_MATERIAL_TEXT) {
      res.status(400).json({ error: `文案材料超过 ${MAX_MATERIAL_TEXT} 字符限制` })
      return
    }
    if (b.fileSize && b.fileSize > MAX_FILE_DESC_BYTES) {
      res.status(400).json({
        error: `文件过大（${Math.round(b.fileSize / 1024 / 1024)}MB），单文件上限 5MB`,
      })
      return
    }

    const materials = {
      ...order.materials,
      copyText: b.copyText ?? order.materials.copyText,
      referenceUrl: b.referenceUrl ?? order.materials.referenceUrl,
      contactInfo: b.contactInfo ?? order.materials.contactInfo,
      fileName: b.fileName ?? order.materials.fileName,
      fileSize: b.fileSize ?? order.materials.fileSize,
      uploadedAt: new Date().toISOString(),
      channel: sourceChannel(req),
    }

    await query(
      `UPDATE website_orders SET materials = $1, status = 'material_submitted', updated_at = NOW() WHERE id = $2`,
      [JSON.stringify(materials), req.params.id],
    )

    if (b.autoGenerate !== false) {
      await query(`UPDATE website_orders SET status = 'ai_generating' WHERE id = $1`, [req.params.id])
      void runGeneration(req.params.id)
    }

    res.json(await loadOrder(req.params.id, uid))
  })

  app.post('/api/website-orders/:id/generate', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const order = await loadOrder(req.params.id, uid)
    if (!order) {
      res.status(404).json({ error: '订单不存在' })
      return
    }
    await query(
      `UPDATE website_orders SET status = 'ai_generating', generate_error = NULL, updated_at = NOW() WHERE id = $1`,
      [req.params.id],
    )
    void runGeneration(req.params.id)
    res.json(await loadOrder(req.params.id, uid))
  })

  app.post('/api/website-orders/:id/confirm-preview', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const order = await loadOrder(req.params.id, uid)
    if (!order) {
      res.status(404).json({ error: '订单不存在' })
      return
    }
    if (!order.previewHtml) {
      res.status(400).json({ error: '请先生成页面预览' })
      return
    }
    await query(
      `UPDATE website_orders SET preview_confirmed_at = NOW(), status = 'pending_confirm', updated_at = NOW() WHERE id = $1`,
      [req.params.id],
    )
    res.json(await loadOrder(req.params.id, uid))
  })

  app.post('/api/website-orders/:id/revisions', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const order = await loadOrder(req.params.id, uid)
    if (!order) {
      res.status(404).json({ error: '订单不存在' })
      return
    }
    const { content } = req.body as { content: string }
    if (!content?.trim()) {
      res.status(400).json({ error: '请填写修改意见' })
      return
    }
    const revId = newId('wor')
    await query(`INSERT INTO website_order_revisions (id, order_id, content) VALUES ($1,$2,$3)`, [
      revId,
      req.params.id,
      content.trim(),
    ])
    await query(
      `UPDATE website_orders SET status = 'revision_requested', preview_confirmed_at = NULL, updated_at = NOW() WHERE id = $1`,
      [req.params.id],
    )
    res.status(201).json({ id: revId })
  })

  app.post('/api/website-orders/:id/deploy-request', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const order = await loadOrder(req.params.id, uid)
    if (!order) {
      res.status(404).json({ error: '订单不存在' })
      return
    }
    if (!order.previewConfirmedAt && !order.previewHtml) {
      res.status(400).json({ error: '请先生成并确认页面预览' })
      return
    }
    if (!order.previewConfirmedAt) {
      res.status(400).json({ error: '页面预览未确认，不能提交部署' })
      return
    }

    const b = req.body as {
      domain?: string
      environment?: string
      deadline?: string
      notes?: string
    }
    if (!b.notes?.trim() && !b.domain?.trim()) {
      res.status(400).json({ error: '请填写部署要求（域名或说明至少一项）' })
      return
    }
    const deployRequirements = {
      domain: b.domain ?? '',
      environment: b.environment ?? 'static',
      deadline: b.deadline ?? '',
      notes: b.notes ?? '',
      submittedAt: new Date().toISOString(),
      channel: sourceChannel(req),
    }
    await query(
      `UPDATE website_orders SET deploy_requirements = $1, status = 'deploy_requested', updated_at = NOW() WHERE id = $2`,
      [JSON.stringify(deployRequirements), req.params.id],
    )
    res.json(await loadOrder(req.params.id, uid))
  })

  app.post('/api/website-orders/:id/accept', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const order = await loadOrder(req.params.id, uid)
    if (!order) {
      res.status(404).json({ error: '订单不存在' })
      return
    }
    if (order.status !== 'acceptance_pending' && order.status !== 'deployed') {
      res.status(400).json({ error: '部署完成后方可验收' })
      return
    }
    await query(
      `UPDATE website_orders SET status = 'completed', updated_at = NOW() WHERE id = $1`,
      [req.params.id],
    )
    res.json(await loadOrder(req.params.id, uid))
  })

  app.post('/api/website-orders/:id/assign', async (req, res) => {
    const uid = userId(req)
    if (!uid || !(await isPlatformAdmin(uid))) {
      res.status(403).json({ error: '需要平台管理员权限' })
      return
    }
    const { assigneeAdminId } = req.body as { assigneeAdminId: string }
    if (!assigneeAdminId) {
      res.status(400).json({ error: '请选择处理人' })
      return
    }
    await query(
      `UPDATE website_orders SET assignee_admin_id = $1, status = 'internal_processing', updated_at = NOW() WHERE id = $2`,
      [assigneeAdminId, req.params.id],
    )
    res.json(await loadOrder(req.params.id))
  })

  app.post('/api/website-orders/:id/deploy-result', async (req, res) => {
    const uid = userId(req)
    if (!uid || !(await isPlatformAdmin(uid))) {
      res.status(403).json({ error: '需要平台管理员权限' })
      return
    }
    const b = req.body as {
      success: boolean
      deployedUrl?: string
      screenshotUrl?: string
      deliveryNote?: string
      failReason?: string
    }
    if (b.success) {
      if (!b.deployedUrl) {
        res.status(400).json({ error: '请填写线上链接' })
        return
      }
      await query(
        `UPDATE website_orders SET deployed_url = $1, deploy_screenshot_url = $2, delivery_note = $3,
         status = 'acceptance_pending', updated_at = NOW() WHERE id = $4`,
        [b.deployedUrl, b.screenshotUrl ?? null, b.deliveryNote ?? null, req.params.id],
      )
    } else {
      await query(
        `UPDATE website_orders SET delivery_note = $1, status = 'internal_processing', updated_at = NOW() WHERE id = $2`,
        [b.failReason ?? '部署失败', req.params.id],
      )
    }
    res.json(await loadOrder(req.params.id))
  })

  app.post('/api/website-orders/:id/need-material', async (req, res) => {
    const uid = userId(req)
    if (!uid || !(await isPlatformAdmin(uid))) {
      res.status(403).json({ error: '需要平台管理员权限' })
      return
    }
    const { message } = req.body as { message: string }
    if (!message?.trim()) {
      res.status(400).json({ error: '请填写补充材料说明' })
      return
    }
    await query(
      `UPDATE website_orders SET status = 'need_material', delivery_note = $1,
       preview_confirmed_at = NULL, updated_at = NOW() WHERE id = $2`,
      [message.trim(), req.params.id],
    )
    res.json(await loadOrder(req.params.id))
  })

  app.post('/api/website-orders/:id/regenerate-preview', async (req, res) => {
    const uid = userId(req)
    if (!uid || !(await isPlatformAdmin(uid))) {
      res.status(403).json({ error: '需要平台管理员权限' })
      return
    }
    await query(
      `UPDATE website_orders SET status = 'ai_generating', preview_confirmed_at = NULL, updated_at = NOW() WHERE id = $1`,
      [req.params.id],
    )
    void runGeneration(req.params.id)
    res.json(await loadOrder(req.params.id))
  })
}
