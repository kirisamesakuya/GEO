import './load-env.js'
import cors from 'cors'
import express from 'express'
import { newId, pool, query } from './db.js'
import {
  mapAiPlan,
  mapBrand,
  mapDeliverable,
  mapGeoAnalysis,
  mapProject,
  mapTask,
  mapUser,
} from './mappers.js'
import { aiFetchBrandFromWebsite, aiSuggestBrandFields } from './ai-brand.js'
import {
  citiesForIndustry,
  DEFAULT_INDUSTRIES,
} from './brand-ai-mock.js'
import { getMinimaxModel, isMinimaxEnabled } from './minimax-client.js'
import {
  DEFAULT_AI_PLATFORMS,
  defaultPlatformIds,
  mockPlatformResults,
  PREMIUM_AI_PLATFORMS,
  validateTargetPlatforms,
} from './geo-platforms.js'
import { ensureAiPlanDraft } from './generate-ai-plan.js'
import { buildAiPlanRefineProposal } from './refine-ai-plan.js'
import {
  ensureExtendedSchema,
  logConfigChange,
  mapConfigItem,
  mapProviderResource,
  type ConfigCategory,
} from './schema-extra.js'
import {
  loadAllPublisherAccounts,
  loadPublisherWallet,
  mockWalletRecharge,
  ensurePublisherWallet,
} from './publisher-wallet.js'
import {
  acceptDelivery,
  assignProvider,
  canTransition,
  insertDeliverable,
  recalculateAllProjectBudgets,
  recalculateProjectBudget,
  setTaskStatus,
  type TaskStatus,
} from './task-transitions.js'
import { registerFreeArticleRoutes } from './register-free-article-routes.js'
import { registerGeoReportRoutes } from './register-geo-report-routes.js'
import { registerWebsiteOrderRoutes } from './register-website-order-routes.js'
import { registerPlatformMetricsRoutes } from './register-platform-metrics-routes.js'
import { registerFreeGeoArticleRoutes } from './register-free-geo-article-routes.js'

const BRAND_HAS_LINKED_WORK = `(
  EXISTS(SELECT 1 FROM projects p WHERE p.brand_id = b.id)
  OR EXISTS(
    SELECT 1 FROM tasks t
    WHERE t.brand_id = b.id AND t.status NOT IN ('completed', 'cancelled')
  )
) AS has_projects`

const app = express()
const port = Number(process.env.PORT ?? 3100)

const defaultCorsOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:8000',
  'http://127.0.0.1:8000',
]

app.use(
  cors({
    origin: process.env.CORS_ORIGIN?.split(',').map((o) => o.trim()).filter(Boolean) ?? defaultCorsOrigins,
  }),
)
app.use(express.json())

app.get('/', (_req, res) => {
  res.json({
    service: 'geo-mock-db-api',
    message: '仅提供 JSON API，请在浏览器打开 http://127.0.0.1:8000 使用 GEO 投放助手',
    health: '/api/health',
    docs: 'mock-db/README.md',
  })
})

/** 兼容 VITE_MOCK_API_URL 未带 /api 前缀时的直连（如 /auth/login → /api/auth/login） */
app.use((req, _res, next) => {
  if (!req.path.startsWith('/api')) {
    const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : ''
    req.url = `/api${req.path}${qs}`
  }
  next()
})

function userId(req: express.Request): string | null {
  const h = req.header('x-user-id')
  return h && h.length > 0 ? h : null
}

async function requirePlatformAdmin(req: express.Request, res: express.Response) {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return null
  }
  const { rows } = await query(`SELECT role FROM users WHERE id = $1`, [uid])
  if (rows[0]?.role !== 'platform_admin') {
    res.status(403).json({ error: '需要平台管理员权限' })
    return null
  }
  return uid
}

async function loadTaskById(taskId: string) {
  const { rows } = await query(
    `SELECT t.*, b.name AS brand_name, p.name AS project_name, pub.display_name AS publisher_name
     FROM tasks t
     JOIN brands b ON b.id = t.brand_id
     LEFT JOIN projects p ON p.id = t.project_id
     JOIN users pub ON pub.id = t.publisher_id
     WHERE t.id = $1`,
    [taskId],
  )
  if (!rows[0]) return null
  const dels = await query(
    `SELECT * FROM deliverables WHERE task_id = $1 ORDER BY version`,
    [taskId],
  )
  return mapTask(rows[0], dels.rows.map(mapDeliverable))
}

async function loadTasksWhere(sql: string, params: unknown[]) {
  const { rows } = await query(
    `SELECT t.*, b.name AS brand_name, p.name AS project_name, pub.display_name AS publisher_name
     FROM tasks t
     JOIN brands b ON b.id = t.brand_id
     LEFT JOIN projects p ON p.id = t.project_id
     JOIN users pub ON pub.id = t.publisher_id
     WHERE ${sql}
     ORDER BY t.scheduled_date DESC, t.id`,
    params,
  )
  const result = []
  for (const row of rows) {
    const dels = await query(
      `SELECT * FROM deliverables WHERE task_id = $1 ORDER BY version`,
      [row.id],
    )
    result.push(mapTask(row, dels.rows.map(mapDeliverable)))
  }
  return result
}

function mapOnboardingRow(r: {
  id: string
  user_id: string | null
  role_type: string
  display_name: string
  subject_type: string
  industry_tags: unknown
  cities: unknown
  contact_name: string
  contact_phone: string
  status: string
  reject_reason?: string | null
  case_note?: string | null
  latest_review_action?: string | null
  latest_review_reason?: string | null
  latest_review_operator_name?: string | null
  latest_review_at?: string | null
  created_at: string
}) {
  let caseNote: string | undefined = r.case_note ?? undefined
  let resourceAccounts:
    | Array<{
        platform: string
        accountName: string
        followers?: string
        quoteRange?: string
        caseLink?: string
      }>
    | undefined
  let serviceCapabilities:
    | {
        contentFormats?: string[]
        serviceIndustries?: string[]
        serviceCities?: string[]
        revisionPolicy?: string
        settlementRule?: string
      }
    | undefined
  let pricingSchedule:
    | {
        basePrice?: string
        urgentSurcharge?: string
        nextAvailableDate?: string
        monthlyCapacity?: string
      }
    | undefined
  try {
    if (r.case_note) {
      const parsed = JSON.parse(r.case_note) as {
        caseNote?: string
        resourceAccounts?: Array<{
          platform: string
          accountName: string
          followers?: string
          quoteRange?: string
          caseLink?: string
        }>
        serviceCapabilities?: {
          contentFormats?: string[]
          serviceIndustries?: string[]
          serviceCities?: string[]
          revisionPolicy?: string
          settlementRule?: string
        }
        pricingSchedule?: {
          basePrice?: string
          urgentSurcharge?: string
          nextAvailableDate?: string
          monthlyCapacity?: string
        }
      }
      if (parsed && typeof parsed === 'object') {
        caseNote = parsed.caseNote ?? caseNote
        resourceAccounts = parsed.resourceAccounts
        serviceCapabilities = parsed.serviceCapabilities
        pricingSchedule = parsed.pricingSchedule
      }
    }
  } catch {
    // keep raw case_note as plain text for backward compatibility
  }

  return {
    id: r.id,
    userId: r.user_id ?? undefined,
    roleType: r.role_type,
    displayName: r.display_name,
    subjectType: r.subject_type,
    industryTags: r.industry_tags as string[],
    cities: r.cities as string[],
    contactName: r.contact_name,
    contactPhone: r.contact_phone,
    status: r.status,
    rejectReason: r.reject_reason ?? undefined,
    caseNote,
    resourceAccounts,
    serviceCapabilities,
    pricingSchedule,
    latestReviewAction: r.latest_review_action ?? undefined,
    latestReviewReason: r.latest_review_reason ?? undefined,
    latestReviewOperatorName: r.latest_review_operator_name ?? undefined,
    latestReviewAt: r.latest_review_at ?? undefined,
    createdAt: r.created_at,
  }
}

function mapOnboardingLogRow(r: {
  id: string
  application_id: string
  action: string
  reason?: string | null
  operator_id?: string | null
  operator_name?: string | null
  created_at: string
}) {
  return {
    id: r.id,
    applicationId: r.application_id,
    action: r.action,
    reason: r.reason ?? undefined,
    operatorId: r.operator_id ?? undefined,
    operatorName: r.operator_name ?? undefined,
    createdAt: r.created_at,
  }
}

app.get('/api/health', async (_req, res) => {
  try {
    await query('SELECT 1')
    res.json({ ok: true, service: 'geo-mock-db-api' })
  } catch (e) {
    res.status(503).json({ ok: false, error: String(e) })
  }
})

app.post('/api/auth/login', async (req, res) => {
  const { phone, role, displayName, password, usePassword } = req.body as {
    phone?: string
    role?: string
    displayName?: string
    password?: string
    usePassword?: boolean
  }
  if (!phone || !role) {
    res.status(400).json({ error: 'phone and role required' })
    return
  }

  if (usePassword) {
    const cfg = await query(`SELECT value FROM app_config WHERE key = 'demo_password'`)
    const demoPwd = cfg.rows[0]?.value ?? '123456'
    if (!password || password !== demoPwd) {
      res.status(401).json({ error: '密码错误（演示密码见登录页说明）' })
      return
    }
  }

  let isNew = false
  let rows

  if (role === 'platform_admin') {
    rows = (await query(`SELECT * FROM users WHERE role = 'platform_admin' LIMIT 1`)).rows
  } else {
    rows = (await query(`SELECT * FROM users WHERE phone = $1 AND role = $2`, [phone, role])).rows
  }

  if (!rows[0]) {
    isNew = true
    const id = newId('u')
    const name = displayName ?? `用户${phone.slice(-4)}`
    await query(
      `INSERT INTO users (id, role, phone, display_name, provider_approved)
       VALUES ($1, $2, $3, $4, $5)`,
      [id, role, role === 'platform_admin' ? null : phone, name, false],
    )
    if (role === 'publisher') {
      await query(`INSERT INTO compute_accounts (user_id, balance) VALUES ($1, 0) ON CONFLICT DO NOTHING`, [
        id,
      ])
      await ensurePublisherWallet(id)
    }
    rows = (await query(`SELECT * FROM users WHERE id = $1`, [id])).rows
  }

  if (rows[0].disabled) {
    res.status(403).json({ error: '账号已被禁用，请联系平台客服' })
    return
  }

  const user = mapUser(rows[0])
  res.json({ user, isNew })
})

app.get('/api/auth/me', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }
  const { rows } = await query(`SELECT * FROM users WHERE id = $1`, [uid])
  if (!rows[0]) {
    res.status(404).json({ error: '用户不存在' })
    return
  }
  res.json({ user: mapUser(rows[0]) })
})

app.get('/api/users', async (req, res) => {
  const role = req.query.role as string | undefined
  const sql = role ? `SELECT * FROM users WHERE role = $1 ORDER BY created_at` : `SELECT * FROM users ORDER BY role, created_at`
  const params = role ? [role] : []
  const { rows } = await query(sql, params)
  res.json(rows.map(mapUser))
})

app.get('/api/config', async (_req, res) => {
  const { rows } = await query(`SELECT key, value FROM app_config`)
  const config: Record<string, string> = {}
  for (const r of rows) config[r.key] = r.value
  res.json(config)
})

/** 三端统一快照：按当前登录用户角色过滤 */
app.get('/api/snapshot', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }

  const userRes = await query(`SELECT * FROM users WHERE id = $1`, [uid])
  if (!userRes.rows[0]) {
    res.status(404).json({ error: 'user not found' })
    return
  }
  const user = mapUser(userRes.rows[0])
  await recalculateAllProjectBudgets()
  const configRes = await query(`SELECT key, value FROM app_config`)
  const config: Record<string, string> = {}
  for (const r of configRes.rows) config[r.key] = r.value

  let brands: ReturnType<typeof mapBrand>[] = []
  let projects: ReturnType<typeof mapProject>[] = []
  let tasks: Awaited<ReturnType<typeof loadTasksWhere>> = []
  let geoAnalyses: ReturnType<typeof mapGeoAnalysis>[] = []
  let computeBalance = 0
  let computeLedger: unknown[] = []
  let quotes: unknown[] = []
  let onboarding: unknown[] = []
  let dashboard = {
    open: 0,
    delivering: 0,
    submitted: 0,
    revision: 0,
    dispute: 0,
    inProgressTotal: 0,
    pendingOnboarding: 0,
  }

  if (user.role === 'publisher') {
    const brandRows = await query(
      `SELECT b.*, ${BRAND_HAS_LINKED_WORK}
       FROM brands b WHERE b.publisher_id = $1 AND b.status = 'active' ORDER BY b.created_at`,
      [uid],
    )
    brands = brandRows.rows.map((r) => mapBrand(r, r.has_projects))

    const allBrands = await query(`SELECT b.*, ${BRAND_HAS_LINKED_WORK} FROM brands b WHERE b.publisher_id = $1`, [uid])
    const brandList = allBrands.rows.map((r) => mapBrand(r, r.has_projects))

    const projRows = await query(`SELECT * FROM projects WHERE publisher_id = $1 ORDER BY start_date DESC`, [uid])
    projects = projRows.rows.map(mapProject)
    tasks = await loadTasksWhere('t.publisher_id = $1 AND t.type <> $2', [uid, 'free_geo_article'])

    const geoRows = await query(
      `SELECT g.*, b.name AS brand_name FROM geo_analyses g JOIN brands b ON b.id = g.brand_id WHERE g.publisher_id = $1 ORDER BY g.created_at DESC`,
      [uid],
    )
    geoAnalyses = geoRows.rows.map(mapGeoAnalysis)

    const acc = await query(`SELECT balance FROM compute_accounts WHERE user_id = $1`, [uid])
    computeBalance = Number(acc.rows[0]?.balance ?? 0)
    const led = await query(`SELECT * FROM compute_ledger WHERE user_id = $1 ORDER BY created_at DESC`, [uid])
    computeLedger = led.rows.map((r) => ({
      id: r.id,
      type: r.type,
      amount: r.amount,
      balanceAfter: r.balance_after,
      remark: r.remark,
      createdAt: r.created_at,
      analysisId: r.analysis_id ?? undefined,
    }))

    const quotesRes = await query(
      `SELECT q.*, u.display_name AS provider_name FROM quotes q
       JOIN users u ON u.id = q.provider_id
       JOIN tasks t ON t.id = q.task_id WHERE t.publisher_id = $1`,
      [uid],
    )
    quotes = quotesRes.rows.map((r) => ({
      id: r.id,
      taskId: r.task_id,
      providerId: r.provider_id,
      providerName: r.provider_name,
      amount: Number(r.amount),
      deliveryDays: r.delivery_days,
      message: r.message,
      status: r.status,
    }))

    const wallet = await loadPublisherWallet(uid)

    res.json({
      user,
      config,
      brands: brandList,
      activeBrands: brands,
      projects,
      tasks,
      geoAnalyses,
      computeBalance,
      computeLedger,
      quotes,
      onboarding: [],
      dashboard,
      wallet,
    })
    return
  }

  if (user.role === 'provider') {
    tasks = await loadTasksWhere(`t.assignee_provider_id = $1`, [uid])
    const market = await loadTasksWhere(
      `t.status IN ('open', 'quoted') AND t.type NOT IN ('free_article', 'free_geo_article')`,
      [],
    )
    const quotesRes = await query(
      `SELECT q.*, u.display_name AS provider_name FROM quotes q JOIN users u ON u.id = q.provider_id WHERE q.provider_id = $1`,
      [uid],
    )
    quotes = quotesRes.rows.map((r) => ({
      id: r.id,
      taskId: r.task_id,
      providerId: r.provider_id,
      providerName: r.provider_name,
      amount: Number(r.amount),
      deliveryDays: r.delivery_days,
      message: r.message,
      status: r.status,
    }))

    res.json({
      user,
      config,
      brands: [],
      activeBrands: [],
      projects: [],
      tasks,
      marketTasks: market,
      geoAnalyses: [],
      computeBalance: 0,
      computeLedger: [],
      quotes,
      onboarding: [],
      dashboard,
    })
    return
  }

  // platform_admin
  projects = (await query(`SELECT * FROM projects ORDER BY start_date DESC`)).rows.map(mapProject)
  tasks = await loadTasksWhere('TRUE AND t.type <> $1', ['free_geo_article'])
  const brandAll = await query(
    `SELECT b.*, ${BRAND_HAS_LINKED_WORK} FROM brands b ORDER BY b.created_at`,
  )
  brands = brandAll.rows.map((r) => mapBrand(r, r.has_projects))

  const geoRows = await query(
    `SELECT g.*, b.name AS brand_name FROM geo_analyses g JOIN brands b ON b.id = g.brand_id ORDER BY g.created_at DESC`,
  )
  geoAnalyses = geoRows.rows.map(mapGeoAnalysis)

  const stats = await query(`
    SELECT status, COUNT(*)::int AS cnt FROM tasks GROUP BY status
  `)
  const statusMap: Record<string, number> = {}
  for (const s of stats.rows) statusMap[s.status] = s.cnt

  dashboard = {
    open: statusMap.open ?? 0,
    delivering: statusMap.delivering ?? 0,
    submitted: statusMap.submitted ?? 0,
    revision: statusMap.revision ?? 0,
    dispute: statusMap.dispute ?? 0,
    inProgressTotal:
      (statusMap.open ?? 0) +
      (statusMap.delivering ?? 0) +
      (statusMap.submitted ?? 0) +
      (statusMap.revision ?? 0) +
      (statusMap.dispute ?? 0) +
      (statusMap.assigned ?? 0) +
      (statusMap.quoted ?? 0),
    pendingOnboarding: (
      await query(
        `SELECT COUNT(*)::int AS c FROM onboarding_applications WHERE status = 'pending' AND role_type = 'provider'`,
      )
    ).rows[0].c,
  }

  const onb = await query(
    `SELECT * FROM onboarding_applications WHERE role_type = 'provider' ORDER BY created_at DESC`,
  )
  onboarding = onb.rows.map((r) => mapOnboardingRow(r as Parameters<typeof mapOnboardingRow>[0]))

  const led = await query(`SELECT * FROM compute_ledger ORDER BY created_at DESC LIMIT 100`)
  computeLedger = led.rows.map((r) => ({
    id: r.id,
    type: r.type,
    amount: r.amount,
    balanceAfter: r.balance_after,
    remark: r.remark,
    createdAt: r.created_at,
    analysisId: r.analysis_id ?? undefined,
  }))

  res.json({
    user,
    config,
    brands,
    activeBrands: brands.filter((b) => b.status === 'active'),
    projects,
    tasks,
    geoAnalyses,
    computeBalance: 0,
    computeLedger,
    quotes: (
      await query(
        `SELECT q.*, u.display_name AS provider_name FROM quotes q JOIN users u ON u.id = q.provider_id`,
      )
    ).rows.map((r) => ({
      id: r.id,
      taskId: r.task_id,
      providerId: r.provider_id,
      providerName: r.provider_name,
      amount: Number(r.amount),
      deliveryDays: r.delivery_days,
      message: r.message,
      status: r.status,
    })),
    onboarding,
    dashboard,
    publishers: (await query(`SELECT * FROM users WHERE role = 'publisher'`)).rows.map(mapUser),
    publisherAccounts: await loadAllPublisherAccounts(),
  })
})

app.get('/api/wallet', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }
  const user = await query(`SELECT role FROM users WHERE id = $1`, [uid])
  if (user.rows[0]?.role !== 'publisher') {
    res.status(403).json({ error: '仅发布端可查看预算账户' })
    return
  }
  res.json(await loadPublisherWallet(uid))
})

app.post('/api/wallet/mock-recharge', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }
  const { amount } = req.body as { amount?: number }
  try {
    const balance = await mockWalletRecharge(uid, amount ?? 1000)
    res.json({ balance })
  } catch (e) {
    res.status(400).json({ error: e instanceof Error ? e.message : '充值失败' })
  }
})

app.get('/api/brands/form-options', async (req, res) => {
  const industryParam = (req.query.industry as string) || ''
  let industries = DEFAULT_INDUSTRIES
  try {
    const { rows } = await query(
      `SELECT name FROM platform_config_items WHERE category = 'industry' AND status = 'active' ORDER BY name`,
    )
    if (rows.length > 0) industries = rows.map((r) => r.name as string)
  } catch {
    /* 表未初始化时用默认 */
  }
  const cities = industryParam ? citiesForIndustry(industryParam) : citiesForIndustry('医美/口腔')
  res.json({ industries, cities })
})

app.post('/api/brands/fetch-from-website', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }
  const { websiteUrl } = req.body as { websiteUrl?: string }
  if (!websiteUrl?.trim()) {
    res.status(400).json({ error: '请填写官网地址' })
    return
  }
  try {
    res.json(await aiFetchBrandFromWebsite(websiteUrl))
  } catch (e) {
    res.status(400).json({ error: e instanceof Error ? e.message : '抓取失败' })
  }
})

app.post('/api/brands/ai-assist', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }
  const body = req.body as {
    name?: string
    industry?: string
    city?: string
    businessDescription?: string
    competitors?: string
  }
  if (!body.name?.trim() && !body.businessDescription?.trim()) {
    res.status(400).json({ error: '请至少填写品牌名称或主营业务后再使用 AI 辅助' })
    return
  }
  res.json(await aiSuggestBrandFields({ ...body, name: body.name ?? '' }))
})

app.get('/api/brands', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }
  const { rows } = await query(
    `SELECT b.*, ${BRAND_HAS_LINKED_WORK}
     FROM brands b WHERE b.publisher_id = $1 ORDER BY b.created_at DESC`,
    [uid],
  )
  res.json(rows.map((r) => mapBrand(r, r.has_projects)))
})

app.post('/api/brands', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }
  const b = req.body
  const id = b.id && String(b.id).length < 40 ? b.id : newId('b')
  await query(
    `INSERT INTO brands (id, publisher_id, name, industry, city, business_description, competitors, keywords, website, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     ON CONFLICT (id) DO UPDATE SET
       name = EXCLUDED.name, industry = EXCLUDED.industry, city = EXCLUDED.city,
       business_description = EXCLUDED.business_description, competitors = EXCLUDED.competitors,
       keywords = EXCLUDED.keywords, website = EXCLUDED.website, status = EXCLUDED.status`,
    [
      id,
      uid,
      b.name,
      b.industry,
      b.city ?? null,
      b.businessDescription,
      b.competitors ?? null,
      b.keywords ?? null,
      b.website ?? null,
      b.status ?? 'active',
    ],
  )
  const { rows } = await query(
    `SELECT b.*, ${BRAND_HAS_LINKED_WORK} FROM brands b WHERE b.id = $1`,
    [id],
  )
  res.json(mapBrand(rows[0], rows[0].has_projects))
})

app.patch('/api/brands/:id/archive', async (req, res) => {
  const uid = userId(req)
  await query(`UPDATE brands SET status = 'archived' WHERE id = $1 AND publisher_id = $2`, [
    req.params.id,
    uid,
  ])
  res.json({ ok: true })
})

async function isPremiumPlatformsUnlocked(userId: string): Promise<boolean> {
  const recharged = await query(
    `SELECT 1 FROM compute_ledger WHERE user_id = $1 AND (type = 'sync' OR remark LIKE '%充值%') LIMIT 1`,
    [userId],
  )
  if (recharged.rows.length > 0) return true
  const acc = await query(`SELECT balance, premium_unlocked FROM compute_accounts WHERE user_id = $1`, [
    userId,
  ])
  if (acc.rows[0]?.premium_unlocked) return true
  return Number(acc.rows[0]?.balance ?? 0) >= 96
}

app.get('/api/geo/platforms', async (_req, res) => {
  res.json({
    defaultPlatforms: DEFAULT_AI_PLATFORMS,
    premiumPlatforms: PREMIUM_AI_PLATFORMS,
    defaultPlatformIds: defaultPlatformIds(),
  })
})

app.get('/api/compute', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }
  const acc = await query(
    `SELECT balance, premium_unlocked FROM compute_accounts WHERE user_id = $1`,
    [uid],
  )
  const balance = acc.rows[0]?.balance ?? 0
  const premiumUnlocked = await isPremiumPlatformsUnlocked(uid)
  const led = await query(`SELECT * FROM compute_ledger WHERE user_id = $1 ORDER BY created_at DESC`, [uid])
  res.json({
    balance,
    premiumUnlocked,
    defaultPlatforms: DEFAULT_AI_PLATFORMS,
    premiumPlatforms: PREMIUM_AI_PLATFORMS,
    ledger: led.rows.map((r) => ({
      id: r.id,
      type: r.type,
      amount: r.amount,
      balanceAfter: r.balance_after,
      remark: r.remark,
      createdAt: r.created_at,
      analysisId: r.analysis_id ?? undefined,
    })),
  })
})

app.post('/api/compute/grant-welcome', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }
  const exists = await query(
    `SELECT 1 FROM compute_ledger WHERE user_id = $1 AND type = 'grant' AND remark LIKE '%注册赠送%'`,
    [uid],
  )
  if (exists.rows.length > 0) {
    res.json({ granted: false })
    return
  }
  await query(
    `INSERT INTO compute_accounts (user_id, balance) VALUES ($1, 48) ON CONFLICT (user_id) DO UPDATE SET balance = compute_accounts.balance + 48`,
    [uid],
  )
  const bal = (await query(`SELECT balance FROM compute_accounts WHERE user_id = $1`, [uid])).rows[0]
    .balance
  const lid = newId('cl')
  await query(
    `INSERT INTO compute_ledger (id, user_id, type, amount, balance_after, remark) VALUES ($1,$2,'grant',48,$3,$4)`,
    [lid, uid, bal, '新商家注册赠送 GEO 分析算力（¥48，约 1 次标准分析）'],
  )
  res.json({ granted: true, balance: bal })
})

app.get('/api/geo-analyses', async (req, res) => {
  const uid = userId(req)
  const scope = req.query.scope as string | undefined
  let sql = `SELECT g.*, b.name AS brand_name FROM geo_analyses g JOIN brands b ON b.id = g.brand_id`
  const params: unknown[] = []
  if (scope === 'platform') {
    sql += ` ORDER BY g.created_at DESC`
  } else if (uid) {
    sql += ` WHERE g.publisher_id = $1 ORDER BY g.created_at DESC`
    params.push(uid)
  }
  const { rows } = await query(sql, params)
  res.json(rows.map(mapGeoAnalysis))
})

app.get('/api/geo-analyses/:id', async (req, res) => {
  const { rows } = await query(
    `SELECT g.*, b.name AS brand_name FROM geo_analyses g JOIN brands b ON b.id = g.brand_id WHERE g.id = $1`,
    [req.params.id],
  )
  if (!rows[0]) {
    res.status(404).json({ error: 'not found' })
    return
  }
  res.json(mapGeoAnalysis(rows[0]))
})

app.post('/api/geo-analyses', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }
  const { brandId, projectId, targetPlatforms } = req.body as {
    brandId: string
    projectId?: string
    targetPlatforms?: string[]
  }
  const brandRes = await query(`SELECT * FROM brands WHERE id = $1 AND publisher_id = $2`, [brandId, uid])
  if (!brandRes.rows[0]) {
    res.status(400).json({ error: '品牌不存在或已归档' })
    return
  }
  const brand = brandRes.rows[0]
  if (!brand.name || !brand.industry || !brand.business_description) {
    res.status(400).json({ error: '请完善品牌名称、行业和主营业务后再分析' })
    return
  }

  const premiumUnlocked = await isPremiumPlatformsUnlocked(uid)
  const validated = validateTargetPlatforms(targetPlatforms, premiumUnlocked)
  if (!validated.ok) {
    res.status(400).json({ error: validated.error })
    return
  }

  const acc = await query(`SELECT balance FROM compute_accounts WHERE user_id = $1`, [uid])
  const balance = acc.rows[0]?.balance ?? 0
  const cost = validated.cost
  if (balance < cost) {
    res.status(402).json({
      error: `算力余额不足：本次需 ¥${cost}，当前 ¥${balance}，请前往 Agent云 充值后同步`,
    })
    return
  }

  const analysisId = newId('ga')
  const newBalance = balance - cost
  await query(`UPDATE compute_accounts SET balance = $1, updated_at = NOW() WHERE user_id = $2`, [
    newBalance,
    uid,
  ])
  const lid = newId('cl')
  await query(
    `INSERT INTO compute_ledger (id, user_id, type, amount, balance_after, remark, analysis_id)
     VALUES ($1,$2,'consume',$3,$4,$5,$6)`,
    [
      lid,
      uid,
      -cost,
      newBalance,
      `GEO 分析消耗 · ${brand.name} · ${validated.names.join('、')}`,
      analysisId,
    ],
  )
  await query(
    `INSERT INTO geo_analyses (id, brand_id, publisher_id, project_id, status, target_platforms)
     VALUES ($1,$2,$3,$4,'running',$5)`,
    [analysisId, brandId, uid, projectId ?? null, JSON.stringify(validated.ids)],
  )

  const running = mapGeoAnalysis({
    id: analysisId,
    brand_id: brandId,
    brand_name: brand.name,
    project_id: projectId ?? null,
    status: 'running',
    created_at: new Date().toISOString(),
    citation_sources: [],
    content_gaps: [],
    recommendations: [],
    platform_results: [],
    target_platforms: validated.ids,
  })

  res.status(201).json(running)

  const platformIds = validated.ids
  setTimeout(async () => {
    try {
      const mentionRate = 35 + Math.floor(Math.random() * 30)
      const results = mockPlatformResults(platformIds)
      const mentionedCount = results.filter((r) => r.mentioned).length
      await query(
        `UPDATE geo_analyses SET status = 'success', mention_rate = $1,
          rank_summary = $2, competitor_summary = $3,
          citation_sources = $4, content_gaps = $5, recommendations = $6,
          platform_results = $7, completed_at = NOW()
         WHERE id = $8`,
        [
          mentionRate,
          `已在 ${results.length} 个 AI 平台完成探测，${mentionedCount} 个平台提及品牌`,
          brand.competitors
            ? `竞品对比：${String(brand.competitors).split(/[,，]/)[0]} 提及更频繁`
            : '未填写竞品，建议补充后复测',
          JSON.stringify(['第三方测评站', '问答社区', '官网']),
          JSON.stringify(['缺少价格类内容', '问答覆盖不足', '案例背书偏少']),
          JSON.stringify(['新增 2 篇软广', '补充问答任务', '优化可引用 FAQ']),
          JSON.stringify(results),
          analysisId,
        ],
      )
    } catch (e) {
      console.error('geo analysis complete failed', e)
    }
  }, 2200)
})

/** 演示：模拟外部充值到账，解锁增值 AI 平台并增加算力 */
app.post('/api/compute/mock-recharge', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }
  const amount = Number((req.body as { amount?: number }).amount ?? 500)
  await query(
    `INSERT INTO compute_accounts (user_id, balance, premium_unlocked) VALUES ($1, $2, TRUE)
     ON CONFLICT (user_id) DO UPDATE SET
       balance = compute_accounts.balance + $2,
       premium_unlocked = TRUE,
       updated_at = NOW()`,
    [uid, amount],
  )
  const bal = (await query(`SELECT balance FROM compute_accounts WHERE user_id = $1`, [uid])).rows[0]
    .balance
  const lid = newId('cl')
  await query(
    `INSERT INTO compute_ledger (id, user_id, type, amount, balance_after, remark) VALUES ($1,$2,'sync',$3,$4,$5)`,
    [lid, uid, amount, bal, '外部算力平台充值同步（演示）'],
  )
  res.json({ balance: bal, premiumUnlocked: true })
})

app.get('/api/projects', async (req, res) => {
  const uid = userId(req)
  const sql = uid
    ? `SELECT * FROM projects WHERE publisher_id = $1 ORDER BY start_date DESC`
    : `SELECT * FROM projects ORDER BY start_date DESC`
  const params = uid ? [uid] : []
  const { rows } = await query(sql, params)
  res.json(rows.map(mapProject))
})

app.get('/api/projects/:id', async (req, res) => {
  const { rows } = await query(`SELECT * FROM projects WHERE id = $1`, [req.params.id])
  if (!rows[0]) {
    res.status(404).json({ error: 'not found' })
    return
  }
  res.json(mapProject(rows[0]))
})

app.get('/api/projects/:id/tasks', async (req, res) => {
  res.json(await loadTasksWhere('t.project_id = $1', [req.params.id]))
})

app.get('/api/tasks/:id', async (req, res) => {
  const task = await loadTaskById(req.params.id)
  if (!task) {
    res.status(404).json({ error: 'not found' })
    return
  }
  res.json(task)
})

app.get('/api/tasks/marketplace', async (_req, res) => {
  res.json(
    await loadTasksWhere(
      `t.status IN ('open', 'quoted') AND t.type NOT IN ('free_article','free_geo_article')`,
      [],
    ),
  )
})

app.get('/api/tasks/provider/:providerId', async (req, res) => {
  res.json(
    await loadTasksWhere(`t.assignee_provider_id = $1`, [req.params.providerId]),
  )
})

app.get('/api/ai-plans/:projectId', async (req, res) => {
  const analysisId = req.query.analysisId as string | undefined
  if (analysisId) {
    try {
      const plan = await ensureAiPlanDraft(req.params.projectId, analysisId)
      res.json(plan)
      return
    } catch (e) {
      const msg = e instanceof Error ? e.message : '生成失败'
      res.status(400).json({ error: msg })
      return
    }
  }
  const { rows } = await query(
    `SELECT * FROM ai_plan_drafts WHERE project_id = $1 ORDER BY id LIMIT 1`,
    [req.params.projectId],
  )
  if (!rows[0]) {
    res.status(404).json({ error: 'no plan' })
    return
  }
  res.json(mapAiPlan(rows[0]))
})

app.post('/api/ai-plans/:planId/refine', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }
  const planRow = await query(`SELECT * FROM ai_plan_drafts WHERE id = $1`, [req.params.planId])
  if (!planRow.rows[0]) {
    res.status(404).json({ error: '计划不存在' })
    return
  }
  const projectCheck = await query(
    `SELECT id FROM projects WHERE id = $1 AND publisher_id = $2`,
    [planRow.rows[0].project_id, uid],
  )
  if (!projectCheck.rows[0]) {
    res.status(403).json({ error: '无权访问该计划' })
    return
  }
  try {
    const proposal = await buildAiPlanRefineProposal(req.params.planId)
    res.json(proposal)
  } catch (e) {
    res.status(400).json({ error: e instanceof Error ? e.message : '生成调整方案失败' })
  }
})

app.patch('/api/ai-plans/:planId', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }
  const body = req.body as {
    draftTasks?: Array<{
      date: string
      type: string
      title: string
      budget: number
      pricingMode: string
      acceptHint: string
    }>
    summary?: string
    reasoning?: string[]
    riskTips?: string[]
  }
  const { draftTasks, summary, reasoning, riskTips } = body
  if (!draftTasks?.length) {
    res.status(400).json({ error: 'draftTasks 不能为空' })
    return
  }
  const planRow = await query(`SELECT * FROM ai_plan_drafts WHERE id = $1`, [req.params.planId])
  if (!planRow.rows[0]) {
    res.status(404).json({ error: '计划不存在' })
    return
  }
  const projectCheck = await query(
    `SELECT id FROM projects WHERE id = $1 AND publisher_id = $2`,
    [planRow.rows[0].project_id, uid],
  )
  if (!projectCheck.rows[0]) {
    res.status(403).json({ error: '无权修改该计划' })
    return
  }
  const normalized = draftTasks.map((t) => ({
    date: t.date,
    type: t.type,
    title: t.title,
    budget: Number(t.budget) || 0,
    pricingMode: t.pricingMode,
    acceptHint: t.acceptHint,
  }))
  const sets = ['draft_tasks = $1']
  const params: unknown[] = [JSON.stringify(normalized)]
  let idx = 2
  if (summary !== undefined) {
    sets.push(`summary = $${idx++}`)
    params.push(summary)
  }
  if (reasoning !== undefined) {
    sets.push(`reasoning = $${idx++}`)
    params.push(JSON.stringify(reasoning))
  }
  if (riskTips !== undefined) {
    sets.push(`risk_tips = $${idx++}`)
    params.push(JSON.stringify(riskTips))
  }
  params.push(req.params.planId)
  await query(`UPDATE ai_plan_drafts SET ${sets.join(', ')} WHERE id = $${idx}`, params)
  const updated = await query(`SELECT * FROM ai_plan_drafts WHERE id = $1`, [req.params.planId])
  res.json(mapAiPlan(updated.rows[0]))
})

app.get('/api/onboarding', async (_req, res) => {
  const { rows } = await query(
    `SELECT o.*,
            l.action AS latest_review_action,
            l.reason AS latest_review_reason,
            l.operator_name AS latest_review_operator_name,
            l.created_at AS latest_review_at
     FROM onboarding_applications o
     LEFT JOIN LATERAL (
       SELECT action, reason, operator_name, created_at
       FROM onboarding_review_logs
       WHERE application_id = o.id
       ORDER BY created_at DESC
       LIMIT 1
     ) l ON TRUE
     WHERE o.role_type = 'provider'
     ORDER BY o.created_at DESC`,
  )
  res.json(rows.map((r) => mapOnboardingRow(r as Parameters<typeof mapOnboardingRow>[0])))
})

app.get('/api/onboarding/mine', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }
  const { rows } = await query(
    `SELECT * FROM onboarding_applications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`,
    [uid],
  )
  res.json(rows[0] ? mapOnboardingRow(rows[0] as Parameters<typeof mapOnboardingRow>[0]) : null)
})

app.patch('/api/onboarding/:id', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }
  const u = await query(`SELECT role, display_name FROM users WHERE id = $1`, [uid])
  if (u.rows[0]?.role !== 'platform_admin') {
    res.status(403).json({ error: '需要平台管理员权限' })
    return
  }
  const { status, rejectReason } = req.body as { status: string; rejectReason?: string }
  await query(`UPDATE onboarding_applications SET status = $1, reject_reason = $2 WHERE id = $3`, [
    status,
    rejectReason ?? null,
    req.params.id,
  ])
  const appRow = await query(`SELECT * FROM onboarding_applications WHERE id = $1`, [req.params.id])
  if (status === 'approved' && appRow.rows[0]?.user_id) {
    await query(`UPDATE users SET provider_approved = TRUE WHERE id = $1`, [appRow.rows[0].user_id])
  }
  await query(
    `INSERT INTO onboarding_review_logs (id, application_id, action, reason, operator_id, operator_name)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [
      newId('orl'),
      req.params.id,
      status,
      rejectReason ?? null,
      uid,
      (u.rows[0]?.display_name as string) ?? null,
    ],
  )
  res.json({ ok: true })
})

app.get('/api/onboarding/:id/logs', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }
  const u = await query(`SELECT role FROM users WHERE id = $1`, [uid])
  if (u.rows[0]?.role !== 'platform_admin') {
    res.status(403).json({ error: '需要平台管理员权限' })
    return
  }
  const { rows } = await query(
    `SELECT * FROM onboarding_review_logs WHERE application_id = $1 ORDER BY created_at DESC`,
    [req.params.id],
  )
  res.json(rows.map((r) => mapOnboardingLogRow(r as Parameters<typeof mapOnboardingLogRow>[0])))
})

app.post('/api/onboarding', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }
  const existing = await query(
    `SELECT id, status FROM onboarding_applications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`,
    [uid],
  )
  if (existing.rows[0]?.status === 'pending') {
    res.status(409).json({ error: '已有待审核的入驻申请' })
    return
  }
  if (existing.rows[0]?.status === 'approved') {
    res.status(409).json({ error: '已通过入驻审核' })
    return
  }
  const b = req.body as {
    displayName: string
    subjectType: string
    industryTags: string[]
    cities?: string[]
    contactName: string
    contactPhone: string
    caseNote?: string
    resourceAccounts?: Array<{
      platform: string
      accountName: string
      followers?: string
      quoteRange?: string
      caseLink?: string
    }>
    serviceCapabilities?: {
      contentFormats?: string[]
      serviceIndustries?: string[]
      serviceCities?: string[]
      revisionPolicy?: string
      settlementRule?: string
    }
    pricingSchedule?: {
      basePrice?: string
      urgentSurcharge?: string
      nextAvailableDate?: string
      monthlyCapacity?: string
    }
  }
  const casePayload = JSON.stringify({
    caseNote: b.caseNote?.trim() || '',
    resourceAccounts: b.resourceAccounts ?? [],
    serviceCapabilities: b.serviceCapabilities ?? {},
    pricingSchedule: b.pricingSchedule ?? {},
  })
  const id = newId('o')
  await query(
    `INSERT INTO onboarding_applications (id, user_id, role_type, display_name, subject_type, industry_tags, cities, contact_name, contact_phone, case_note, status)
     VALUES ($1,$2,'provider',$3,$4,$5,$6,$7,$8,$9,'pending')`,
    [
      id,
      uid,
      b.displayName,
      b.subjectType,
      JSON.stringify(b.industryTags ?? []),
      JSON.stringify(b.cities ?? []),
      b.contactName,
      b.contactPhone,
      casePayload,
    ],
  )
  const submitter = await query(`SELECT display_name FROM users WHERE id = $1`, [uid])
  await query(
    `INSERT INTO onboarding_review_logs (id, application_id, action, reason, operator_id, operator_name)
     VALUES ($1,$2,'submitted',NULL,$3,$4)`,
    [newId('orl'), id, uid, (submitter.rows[0]?.display_name as string) ?? null],
  )
  res.status(201).json({ id, status: 'pending' })
})

app.post('/api/projects', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }
  const b = req.body as {
    name: string
    brandId: string
    startDate: string
    endDate?: string | null
    totalBudget: number
    city?: string
    industry?: string
    goals?: string
  }
  if (!b.startDate?.trim()) {
    res.status(400).json({ error: '请填写项目开始日期' })
    return
  }
  const brand = await query(`SELECT * FROM brands WHERE id = $1 AND publisher_id = $2`, [
    b.brandId,
    uid,
  ])
  if (!brand.rows[0]) {
    res.status(400).json({ error: '品牌不存在' })
    return
  }
  const id = newId('p')
  const industry = b.industry ?? brand.rows[0].industry
  const city = b.city ?? brand.rows[0].city ?? '全国'
  const budget = Number(b.totalBudget) || 0
  await query(
    `INSERT INTO projects (id, brand_id, publisher_id, name, industry, city, start_date, end_date, total_budget, frozen_budget, spent_budget, available_budget, status, goals)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,0,0,$9,'active',$10)`,
    [
      id,
      b.brandId,
      uid,
      b.name,
      industry,
      city,
      b.startDate,
      b.endDate?.trim() ? b.endDate : null,
      budget,
      b.goals ?? null,
    ],
  )
  const { rows } = await query(`SELECT * FROM projects WHERE id = $1`, [id])
  res.status(201).json(mapProject(rows[0]))
})

app.patch('/api/projects/:id', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }
  const { rows } = await query(`SELECT * FROM projects WHERE id = $1 AND publisher_id = $2`, [
    req.params.id,
    uid,
  ])
  if (!rows[0]) {
    res.status(404).json({ error: '项目不存在' })
    return
  }
  const b = req.body as {
    status?: string
    name?: string
    startDate?: string
    endDate?: string
    totalBudget?: number
  }
  if (b.status === 'archived') {
    const active = await query(
      `SELECT 1 FROM tasks WHERE project_id = $1 AND status NOT IN ('draft', 'completed', 'cancelled') LIMIT 1`,
      [req.params.id],
    )
    if (active.rows[0]) {
      res.status(400).json({ error: '存在进行中任务，请先完成或取消后再归档' })
      return
    }
  }
  await query(
    `UPDATE projects SET
      status = COALESCE($1, status),
      name = COALESCE($2, name),
      start_date = COALESCE($3, start_date),
      end_date = COALESCE($4, end_date),
      total_budget = COALESCE($5, total_budget)
     WHERE id = $6`,
    [
      b.status ?? null,
      b.name ?? null,
      b.startDate ?? null,
      b.endDate ?? null,
      b.totalBudget != null ? b.totalBudget : null,
      req.params.id,
    ],
  )
  const updated = await query(`SELECT * FROM projects WHERE id = $1`, [req.params.id])
  res.json(mapProject(updated.rows[0]))
})

app.post('/api/tasks', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }
  const b = req.body as {
    brandId?: string
    projectId?: string
    type: string
    title: string
    description: string
    budget: number
    pricingMode: string
    dueDate: string
    scheduledDate?: string
    acceptanceCriteria: string[]
    publish?: boolean
  }
  let brandId = b.brandId
  let projectId = b.projectId ?? null

  if (projectId) {
    const proj = await query(`SELECT * FROM projects WHERE id = $1 AND publisher_id = $2`, [
      projectId,
      uid,
    ])
    if (!proj.rows[0]) {
      res.status(400).json({ error: '项目不存在' })
      return
    }
    brandId = brandId ?? proj.rows[0].brand_id
  }

  if (!brandId) {
    res.status(400).json({ error: '请选择品牌' })
    return
  }

  const brand = await query(`SELECT id FROM brands WHERE id = $1 AND publisher_id = $2`, [
    brandId,
    uid,
  ])
  if (!brand.rows[0]) {
    res.status(400).json({ error: '品牌不存在' })
    return
  }

  const id = newId('t')
  const status: TaskStatus = b.publish ? 'open' : 'draft'
  const scheduled = b.scheduledDate ?? b.dueDate
  await query(
    `INSERT INTO tasks (id, brand_id, project_id, publisher_id, type, title, description, budget, pricing_mode, due_date, scheduled_date, priority, status, acceptance_criteria)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'P1',$12,$13)`,
    [
      id,
      brandId,
      projectId,
      uid,
      b.type,
      b.title,
      b.description,
      b.budget,
      b.pricingMode,
      b.dueDate,
      scheduled,
      status,
      JSON.stringify(b.acceptanceCriteria ?? []),
    ],
  )
  if (status === 'open' && projectId) {
    await recalculateProjectBudget(projectId)
  }
  const task = await loadTaskById(id)
  res.status(201).json(task)
})

app.patch('/api/tasks/:id', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }
  const task = await loadTaskById(req.params.id)
  if (!task || task.publisherId !== uid) {
    res.status(404).json({ error: '任务不存在' })
    return
  }
  if (task.status !== 'draft') {
    res.status(400).json({ error: '仅草稿任务可编辑' })
    return
  }
  const b = req.body as {
    type?: string
    title?: string
    description?: string
    budget?: number
    pricingMode?: string
    dueDate?: string
    scheduledDate?: string
    acceptanceCriteria?: string[]
  }
  await query(
    `UPDATE tasks SET
      type = COALESCE($1, type),
      title = COALESCE($2, title),
      description = COALESCE($3, description),
      budget = COALESCE($4, budget),
      pricing_mode = COALESCE($5, pricing_mode),
      due_date = COALESCE($6, due_date),
      scheduled_date = COALESCE($7, scheduled_date),
      acceptance_criteria = COALESCE($8, acceptance_criteria)
     WHERE id = $9`,
    [
      b.type ?? null,
      b.title ?? null,
      b.description ?? null,
      b.budget != null ? b.budget : null,
      b.pricingMode ?? null,
      b.dueDate ?? null,
      b.scheduledDate ?? b.dueDate ?? null,
      b.acceptanceCriteria ? JSON.stringify(b.acceptanceCriteria) : null,
      req.params.id,
    ],
  )
  res.json(await loadTaskById(req.params.id))
})

app.delete('/api/tasks/:id', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }
  const task = await loadTaskById(req.params.id)
  if (!task || task.publisherId !== uid) {
    res.status(404).json({ error: '任务不存在' })
    return
  }
  if (task.status !== 'draft') {
    res.status(400).json({ error: '仅草稿任务可删除' })
    return
  }
  await query(`DELETE FROM tasks WHERE id = $1`, [req.params.id])
  res.json({ ok: true })
})

app.post('/api/tasks/:id/publish', async (req, res) => {
  const uid = userId(req)
  const task = await loadTaskById(req.params.id)
  if (!task || task.publisherId !== uid) {
    res.status(404).json({ error: '任务不存在' })
    return
  }
  await setTaskStatus(req.params.id, 'open')
  res.json(await loadTaskById(req.params.id))
})

app.post('/api/tasks/:id/withdraw', async (req, res) => {
  const uid = userId(req)
  const task = await loadTaskById(req.params.id)
  if (!task || task.publisherId !== uid) {
    res.status(404).json({ error: '任务不存在' })
    return
  }
  await setTaskStatus(req.params.id, 'cancelled')
  res.json(await loadTaskById(req.params.id))
})

app.post('/api/tasks/:id/accept', async (req, res) => {
  const uid = userId(req)
  const provider = await query(`SELECT * FROM users WHERE id = $1 AND role = 'provider'`, [uid])
  if (!provider.rows[0]?.provider_approved) {
    res.status(403).json({ error: '未通过入驻审核' })
    return
  }
  const taskRow = await query(`SELECT * FROM tasks WHERE id = $1`, [req.params.id])
  const t = taskRow.rows[0]
  if (!t || t.pricing_mode !== 'fixed' || t.status !== 'open') {
    res.status(400).json({ error: '仅一口价待接单任务可立即接单' })
    return
  }
  await assignProvider(
    req.params.id,
    uid!,
    provider.rows[0].display_name,
    '接单方',
  )
  res.json(await loadTaskById(req.params.id))
})

app.post('/api/tasks/:id/quotes', async (req, res) => {
  const uid = userId(req)
  const b = req.body as { amount: number; deliveryDays: number; message?: string }
  const taskRow = await query(`SELECT * FROM tasks WHERE id = $1`, [req.params.id])
  const t = taskRow.rows[0]
  if (!t || t.pricing_mode === 'fixed' || !['open', 'quoted'].includes(t.status)) {
    res.status(400).json({ error: '仅报价型待接单任务可提交报价' })
    return
  }
  const qid = newId('q')
  await query(
    `INSERT INTO quotes (id, task_id, provider_id, amount, delivery_days, message, status) VALUES ($1,$2,$3,$4,$5,$6,'pending')`,
    [qid, req.params.id, uid, b.amount, b.deliveryDays, b.message ?? ''],
  )
  if (t.status === 'open') {
    await setTaskStatus(req.params.id, 'quoted')
  }
  res.status(201).json({ id: qid })
})

app.get('/api/tasks/:id/quotes', async (req, res) => {
  const { rows } = await query(
    `SELECT q.*, u.display_name AS provider_name FROM quotes q JOIN users u ON u.id = q.provider_id WHERE q.task_id = $1 AND q.status = 'pending'`,
    [req.params.id],
  )
  res.json(
    rows.map((r) => ({
      id: r.id,
      taskId: r.task_id,
      providerId: r.provider_id,
      providerName: r.provider_name,
      amount: Number(r.amount),
      deliveryDays: r.delivery_days,
      message: r.message,
      status: r.status,
    })),
  )
})

app.post('/api/tasks/:id/quotes/:quoteId/accept', async (req, res) => {
  const uid = userId(req)
  const task = await loadTaskById(req.params.id)
  if (!task || task.publisherId !== uid) {
    res.status(404).json({ error: '任务不存在' })
    return
  }
  const q = await query(`SELECT * FROM quotes WHERE id = $1 AND task_id = $2`, [
    req.params.quoteId,
    req.params.id,
  ])
  if (!q.rows[0]) {
    res.status(404).json({ error: '报价不存在' })
    return
  }
  const prov = await query(`SELECT display_name FROM users WHERE id = $1`, [q.rows[0].provider_id])
  await assignProvider(req.params.id, q.rows[0].provider_id, prov.rows[0].display_name, '接单方')
  await query(`UPDATE quotes SET status = 'accepted' WHERE id = $1`, [req.params.quoteId])
  await query(`UPDATE quotes SET status = 'rejected' WHERE task_id = $1 AND id <> $2`, [
    req.params.id,
    req.params.quoteId,
  ])
  res.json(await loadTaskById(req.params.id))
})

app.post('/api/tasks/:id/start', async (req, res) => {
  const uid = userId(req)
  const t = await query(`SELECT * FROM tasks WHERE id = $1 AND assignee_provider_id = $2`, [
    req.params.id,
    uid,
  ])
  if (!t.rows[0]) {
    res.status(403).json({ error: '无权操作' })
    return
  }
  await setTaskStatus(req.params.id, 'delivering')
  res.json(await loadTaskById(req.params.id))
})

app.post('/api/tasks/:id/deliverables', async (req, res) => {
  const uid = userId(req)
  const t = await query(`SELECT * FROM tasks WHERE id = $1 AND assignee_provider_id = $2`, [
    req.params.id,
    uid,
  ])
  if (!t.rows[0]) {
    res.status(403).json({ error: '无权操作' })
    return
  }
  const b = req.body as { links?: string[]; note: string }
  await insertDeliverable(req.params.id, b)
  const status = t.rows[0].status as TaskStatus
  if (status === 'delivering' || status === 'revision') {
    await setTaskStatus(req.params.id, 'submitted')
  }
  res.json(await loadTaskById(req.params.id))
})

app.post('/api/tasks/:id/accept-delivery', async (req, res) => {
  const uid = userId(req)
  const task = await loadTaskById(req.params.id)
  if (!task || task.publisherId !== uid) {
    res.status(404).json({ error: '任务不存在' })
    return
  }
  if (task.status !== 'submitted') {
    res.status(400).json({ error: '仅待验收状态可验收通过' })
    return
  }
  if (!task.deliverables?.length) {
    res.status(400).json({ error: '无交付物不可验收' })
    return
  }
  try {
    await acceptDelivery(req.params.id)
  } catch (e) {
    res.status(400).json({ error: e instanceof Error ? e.message : '验收失败' })
    return
  }
  res.json(await loadTaskById(req.params.id))
})

app.post('/api/tasks/:id/revision', async (req, res) => {
  const uid = userId(req)
  const { reason } = req.body as { reason: string }
  if (!reason?.trim()) {
    res.status(400).json({ error: '必须填写返修原因' })
    return
  }
  const task = await loadTaskById(req.params.id)
  if (!task || task.publisherId !== uid) {
    res.status(404).json({ error: '任务不存在' })
    return
  }
  if (task.status !== 'submitted') {
    res.status(400).json({ error: '仅待验收状态可要求返修' })
    return
  }
  if (!task.deliverables?.length) {
    res.status(400).json({ error: '尚无交付物，无法发起返修' })
    return
  }
  try {
    await setTaskStatus(req.params.id, 'revision', { revisionReason: reason.trim() })
  } catch (e) {
    res.status(400).json({ error: e instanceof Error ? e.message : '返修失败' })
    return
  }
  res.json(await loadTaskById(req.params.id))
})

app.post('/api/tasks/:id/dispute', async (req, res) => {
  const uid = userId(req)
  const { note } = req.body as { note: string }
  if (!note?.trim()) {
    res.status(400).json({ error: '必须填写争议说明' })
    return
  }
  const task = await loadTaskById(req.params.id)
  if (!task || task.publisherId !== uid) {
    res.status(404).json({ error: '任务不存在' })
    return
  }
  const from = task.status as TaskStatus
  if (!canTransition(from, 'dispute')) {
    res.status(400).json({ error: '当前状态不可申请平台介入' })
    return
  }
  await setTaskStatus(req.params.id, 'dispute', { disputeReason: note })
  res.json(await loadTaskById(req.params.id))
})

app.post('/api/tasks/:id/resolve', async (req, res) => {
  const admin = await requirePlatformAdmin(req, res)
  if (!admin) return
  const { resolution, reason } = req.body as {
    resolution: 'completed' | 'revision' | 'cancelled'
    reason: string
  }
  if (!reason?.trim()) {
    res.status(400).json({ error: '必须填写裁定原因' })
    return
  }
  const task = await loadTaskById(req.params.id)
  if (!task || task.status !== 'dispute') {
    res.status(400).json({ error: '非争议任务' })
    return
  }
  const target =
    resolution === 'completed' ? 'completed' : resolution === 'revision' ? 'revision' : 'cancelled'
  await setTaskStatus(req.params.id, target, { disputeReason: reason })
  res.json(await loadTaskById(req.params.id))
})

app.post('/api/ai-plans/:projectId/apply', async (req, res) => {
  const uid = userId(req)
  const { geoAnalysisId } = req.body as { geoAnalysisId: string }
  const plan = await query(
    `SELECT * FROM ai_plan_drafts WHERE project_id = $1 AND geo_analysis_id = $2 LIMIT 1`,
    [req.params.projectId, geoAnalysisId],
  )
  if (!plan.rows[0]) {
    res.status(404).json({ error: '无可用 AI 计划' })
    return
  }
  const proj = await query(`SELECT brand_id FROM projects WHERE id = $1`, [req.params.projectId])
  const brandId = proj.rows[0]?.brand_id as string | undefined
  if (!brandId) {
    res.status(400).json({ error: '项目不存在' })
    return
  }
  const drafts = plan.rows[0].draft_tasks as Array<{
    date: string
    type: string
    title: string
    budget: number
    pricingMode: string
  }>
  const created: string[] = []
  for (const d of drafts) {
    const id = newId('t')
    await query(
      `INSERT INTO tasks (id, brand_id, project_id, publisher_id, type, title, description, budget, pricing_mode, due_date, scheduled_date, priority, status, acceptance_criteria, geo_analysis_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'P1','draft',$12,$13)`,
      [
        id,
        brandId,
        req.params.projectId,
        uid,
        d.type,
        d.title,
        `AI 草稿：${d.title}`,
        d.budget,
        d.pricingMode,
        d.date,
        d.date,
        JSON.stringify(['按 AI 计划验收']),
        geoAnalysisId,
      ],
    )
    created.push(id)
  }
  res.json({ taskIds: created, count: created.length })
})

app.get('/api/platform/config', async (req, res) => {
  const category = req.query.category as string | undefined
  const sql = category
    ? `SELECT * FROM platform_config_items WHERE category = $1 ORDER BY status, name`
    : `SELECT * FROM platform_config_items ORDER BY category, status, name`
  const params = category ? [category] : []
  const { rows } = await query(sql, params)
  res.json(rows.map(mapConfigItem))
})

app.get('/api/platform/config/logs', async (req, res) => {
  const admin = await requirePlatformAdmin(req, res)
  if (!admin) return
  const { rows } = await query(
    `SELECT * FROM config_change_logs ORDER BY created_at DESC LIMIT 50`,
  )
  res.json(
    rows.map((r) => ({
      id: r.id,
      configId: r.config_id,
      action: r.action,
      operatorId: r.operator_id ?? undefined,
      detail: r.detail,
      createdAt: r.created_at,
    })),
  )
})

app.post('/api/platform/config', async (req, res) => {
  const admin = await requirePlatformAdmin(req, res)
  if (!admin) return
  const { category, name, payload } = req.body as {
    category: ConfigCategory
    name: string
    payload?: Record<string, unknown>
  }
  if (!category || !name?.trim()) {
    res.status(400).json({ error: '分类与名称必填' })
    return
  }
  const id = newId('cfg')
  await query(
    `INSERT INTO platform_config_items (id, category, name, payload) VALUES ($1,$2,$3,$4)`,
    [id, category, name.trim(), JSON.stringify(payload ?? {})],
  )
  await logConfigChange(id, 'create', admin, `新增：${name}`)
  const row = await query(`SELECT * FROM platform_config_items WHERE id = $1`, [id])
  res.status(201).json(mapConfigItem(row.rows[0]))
})

app.patch('/api/platform/config/:id', async (req, res) => {
  const admin = await requirePlatformAdmin(req, res)
  if (!admin) return
  const { name, payload, status } = req.body as {
    name?: string
    payload?: Record<string, unknown>
    status?: 'active' | 'disabled'
  }
  const cur = await query(`SELECT * FROM platform_config_items WHERE id = $1`, [req.params.id])
  if (!cur.rows[0]) {
    res.status(404).json({ error: '配置不存在' })
    return
  }
  if (status === 'disabled' && Number(cur.rows[0].ref_count) > 0) {
    res.status(400).json({ error: '已被任务引用，不可删除，请停用' })
    return
  }
  await query(
    `UPDATE platform_config_items SET
      name = COALESCE($1, name),
      payload = COALESCE($2, payload),
      status = COALESCE($3, status),
      updated_at = NOW()
     WHERE id = $4`,
    [
      name?.trim() ?? null,
      payload ? JSON.stringify(payload) : null,
      status ?? null,
      req.params.id,
    ],
  )
  const action = status === 'disabled' ? 'disable' : 'update'
  await logConfigChange(req.params.id, action, admin, `${action}：${name ?? cur.rows[0].name}`)
  const row = await query(`SELECT * FROM platform_config_items WHERE id = $1`, [req.params.id])
  res.json(mapConfigItem(row.rows[0]))
})

app.patch('/api/users/:id/disabled', async (req, res) => {
  const admin = await requirePlatformAdmin(req, res)
  if (!admin) return
  const { disabled } = req.body as { disabled: boolean }
  await query(`UPDATE users SET disabled = $1 WHERE id = $2`, [disabled, req.params.id])
  const row = await query(`SELECT * FROM users WHERE id = $1`, [req.params.id])
  if (!row.rows[0]) {
    res.status(404).json({ error: '用户不存在' })
    return
  }
  res.json(mapUser(row.rows[0]))
})

app.post('/api/tasks/:id/intervene', async (req, res) => {
  const admin = await requirePlatformAdmin(req, res)
  if (!admin) return
  const { reason } = req.body as { reason: string }
  if (!reason?.trim()) {
    res.status(400).json({ error: '必须填写介入原因' })
    return
  }
  const task = await loadTaskById(req.params.id)
  if (!task) {
    res.status(404).json({ error: '任务不存在' })
    return
  }
  const from = task.status as TaskStatus
  if (!canTransition(from, 'dispute')) {
    res.status(400).json({ error: '当前状态不可平台介入' })
    return
  }
  await setTaskStatus(req.params.id, 'dispute', { disputeReason: `[平台介入] ${reason}` })
  res.json(await loadTaskById(req.params.id))
})

/** 演示：将接单端体验账号恢复为「未入驻」初始状态 */
app.post('/api/demo/reset-provider-onboarding', async (req, res) => {
  const phone = ((req.body as { phone?: string })?.phone ?? '13900000004').trim()
  const userRes = await query(`SELECT id FROM users WHERE phone = $1 AND role = 'provider'`, [phone])
  if (!userRes.rows[0]) {
    res.status(404).json({ error: '演示接单账号不存在' })
    return
  }
  const uid = userRes.rows[0].id as string
  await query(`UPDATE users SET provider_approved = FALSE WHERE id = $1`, [uid])
  await query(`DELETE FROM onboarding_applications WHERE user_id = $1`, [uid])
  res.json({ ok: true, userId: uid })
})

app.get('/api/provider/resources', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }
  const { rows } = await query(
    `SELECT * FROM provider_resources WHERE provider_id = $1 ORDER BY created_at DESC`,
    [uid],
  )
  res.json(rows.map(mapProviderResource))
})

app.post('/api/provider/resources', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }
  const b = req.body as {
    resourceType?: string
    mediaPlatform?: string
    mediaAttribute?: string
    name: string
    logoUrl?: string
    url?: string
    priceRange?: string
    note?: string
  }
  if (!b.name?.trim()) {
    res.status(400).json({ error: '资源名称必填' })
    return
  }
  const resourceType = b.resourceType === 'other' ? 'other' : 'media'
  if (resourceType === 'media' && !b.mediaAttribute?.trim()) {
    res.status(400).json({ error: '请选择媒体属性（官方、自媒体等）' })
    return
  }
  const id = newId('res')
  await query(
    `INSERT INTO provider_resources (id, provider_id, resource_type, media_platform, media_attribute, name, logo_url, url, price_range, note)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [
      id,
      uid,
      resourceType,
      resourceType === 'media' ? b.mediaPlatform ?? null : null,
      resourceType === 'media' ? b.mediaAttribute?.trim() ?? null : null,
      b.name.trim(),
      b.logoUrl?.trim() || null,
      b.url ?? null,
      b.priceRange ?? null,
      b.note ?? null,
    ],
  )
  const row = await query(`SELECT * FROM provider_resources WHERE id = $1`, [id])
  res.status(201).json(mapProviderResource(row.rows[0]))
})

app.patch('/api/provider/resources/:id', async (req, res) => {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return
  }
  const b = req.body as {
    resourceType?: string
    mediaPlatform?: string
    mediaAttribute?: string
    name?: string
    logoUrl?: string
    url?: string
    priceRange?: string
    note?: string
    status?: 'active' | 'disabled'
  }
  const cur = await query(`SELECT * FROM provider_resources WHERE id = $1 AND provider_id = $2`, [
    req.params.id,
    uid,
  ])
  if (!cur.rows[0]) {
    res.status(404).json({ error: '资源不存在' })
    return
  }
  const resourceType =
    b.resourceType === 'other' ? 'other' : b.resourceType === 'media' ? 'media' : null
  await query(
    `UPDATE provider_resources SET
      resource_type = COALESCE($1, resource_type),
      media_platform = COALESCE($2, media_platform),
      media_attribute = COALESCE($3, media_attribute),
      name = COALESCE($4, name),
      logo_url = COALESCE($5, logo_url),
      url = COALESCE($6, url),
      price_range = COALESCE($7, price_range),
      note = COALESCE($8, note),
      status = COALESCE($9, status)
     WHERE id = $10`,
    [
      resourceType,
      b.mediaPlatform ?? null,
      b.mediaAttribute ?? null,
      b.name?.trim() ?? null,
      b.logoUrl !== undefined ? b.logoUrl?.trim() || null : null,
      b.url ?? null,
      b.priceRange ?? null,
      b.note ?? null,
      b.status ?? null,
      req.params.id,
    ],
  )
  const row = await query(`SELECT * FROM provider_resources WHERE id = $1`, [req.params.id])
  res.json(mapProviderResource(row.rows[0]))
})

async function ensureDemoColumns() {
  await query(`ALTER TABLE tasks ADD COLUMN IF NOT EXISTS revision_reason TEXT`)
  await query(`ALTER TABLE tasks ADD COLUMN IF NOT EXISTS dispute_reason TEXT`)
  await query(`ALTER TABLE geo_analyses ADD COLUMN IF NOT EXISTS target_platforms JSONB DEFAULT '[]'`)
  await query(`ALTER TABLE brands ADD COLUMN IF NOT EXISTS website VARCHAR(500)`)
  await query(
    `ALTER TABLE compute_accounts ADD COLUMN IF NOT EXISTS premium_unlocked BOOLEAN NOT NULL DEFAULT FALSE`,
  )
  await query(`
    DO $$ BEGIN
      ALTER TABLE compute_accounts
        ALTER COLUMN balance TYPE NUMERIC(12,2) USING (
          CASE WHEN balance IS NOT NULL AND balance <= 20 THEN balance * 48 ELSE balance END
        )::numeric(12,2);
    EXCEPTION WHEN others THEN NULL;
    END $$
  `)
  await query(`
    DO $$ BEGIN
      ALTER TABLE compute_ledger ALTER COLUMN amount TYPE NUMERIC(12,2) USING amount::numeric(12,2);
      ALTER TABLE compute_ledger ALTER COLUMN balance_after TYPE NUMERIC(12,2) USING balance_after::numeric(12,2);
    EXCEPTION WHEN others THEN NULL;
    END $$
  `)
  await ensureExtendedSchema()
  await recalculateAllProjectBudgets()
}

ensureDemoColumns().catch((e) => console.warn('ensureDemoColumns', e))

registerFreeArticleRoutes(app).catch((e) => console.warn('registerFreeArticleRoutes', e))

registerGeoReportRoutes(app).catch((e) => console.warn('registerGeoReportRoutes', e))

registerWebsiteOrderRoutes(app).catch((e) => console.warn('registerWebsiteOrderRoutes', e))
registerPlatformMetricsRoutes(app)
registerFreeGeoArticleRoutes(app).catch((e) => console.warn('registerFreeGeoArticleRoutes', e))

app.listen(port, () => {
  console.log(`GEO mock API listening on http://127.0.0.1:${port}`)
  if (isMinimaxEnabled()) {
    console.log(
      `[ai] MiniMax 已启用 · 模型 ${getMinimaxModel()}（密钥来自 mock-db/.env，不会进入 Git）`,
    )
  } else {
    console.log('[ai] 未配置 MINIMAX_API_KEY，品牌/计划相关接口使用本地 Mock')
  }
})

let poolClosed = false
async function closePoolOnce() {
  if (poolClosed) return
  poolClosed = true
  try {
    await pool.end()
  } catch {
    /* tsx 热重载可能重复触发 */
  }
}
process.once('SIGTERM', () => {
  void closePoolOnce()
})
process.once('SIGINT', () => {
  void closePoolOnce()
})
