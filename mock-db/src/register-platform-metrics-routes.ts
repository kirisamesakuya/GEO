import type { Express, Request } from 'express'
import { query } from './db.js'

function userId(req: Request): string | null {
  return (req.headers['x-user-id'] as string) ?? null
}

async function isPlatformAdmin(uid: string) {
  const r = await query(`SELECT role FROM users WHERE id = $1`, [uid])
  return r.rows[0]?.role === 'platform_admin'
}

function dateFilter(period: string, column: string): string {
  if (period === 'today') return `${column} >= CURRENT_DATE`
  if (period === '7d') return `${column} >= NOW() - INTERVAL '7 days'`
  return 'TRUE'
}

async function countFiltered(table: string, period: string, extra = '') {
  const where = [dateFilter(period, 'created_at'), extra].filter(Boolean).join(' AND ')
  const { rows } = await query(`SELECT COUNT(*)::int AS c FROM ${table} WHERE ${where}`)
  return rows[0].c as number
}

export function registerPlatformMetricsRoutes(app: Express) {
  app.get('/api/platform/metrics', async (req, res) => {
    const uid = userId(req)
    if (!uid || !(await isPlatformAdmin(uid))) {
      res.status(403).json({ error: '需要平台管理员权限' })
      return
    }

    const period = (req.query.period as string) || 'all'
    const dlFilter = dateFilter(period, 'created_at')

    const [
      publishers,
      brands,
      freeArticles,
      geoAnalyses,
      reportDownloads,
      websiteOrders,
      hermesPending,
      hermesSuccess,
      hermesFailed,
      websitePendingInternal,
      websiteDeployed,
      websitePendingAccept,
    ] = await Promise.all([
      countFiltered('users', period, `role = 'publisher'`),
      countFiltered('brands', period),
      (async () => {
        const { rows } = await query(
          `SELECT COUNT(*)::int AS c FROM tasks t WHERE t.type = 'free_article' AND ${dateFilter(period, 't.created_at')}`,
        )
        return rows[0].c as number
      })(),
      countFiltered('geo_analyses', period),
      (async () => {
        const { rows } = await query(
          `SELECT COUNT(*)::int AS c FROM geo_report_downloads WHERE ${dlFilter}`,
        )
        return rows[0].c as number
      })(),
      countFiltered('website_orders', period),
      query(`SELECT COUNT(*)::int AS c FROM hermes_publish_tasks WHERE status = 'pending'`).then(
        (r) => r.rows[0].c as number,
      ),
      query(`SELECT COUNT(*)::int AS c FROM hermes_publish_tasks WHERE status = 'success'`).then(
        (r) => r.rows[0].c as number,
      ),
      query(`SELECT COUNT(*)::int AS c FROM hermes_publish_tasks WHERE status = 'failed'`).then(
        (r) => r.rows[0].c as number,
      ),
      query(
        `SELECT COUNT(*)::int AS c FROM website_orders WHERE status IN ('deploy_requested','revision_requested','internal_processing')`,
      ).then((r) => r.rows[0].c as number),
      query(
        `SELECT COUNT(*)::int AS c FROM website_orders WHERE status IN ('deployed','acceptance_pending')`,
      ).then((r) => r.rows[0].c as number),
      query(
        `SELECT COUNT(*)::int AS c FROM website_orders WHERE status = 'acceptance_pending'`,
      ).then((r) => r.rows[0].c as number),
    ])

    res.json({
      period,
      publishers,
      brands,
      freeArticles,
      geoAnalyses,
      reportDownloads,
      websiteOrders,
      hermesPending,
      hermesSuccess,
      hermesFailed,
      websitePendingInternal,
      websiteDeployed,
      websitePendingAccept,
    })
  })
}
