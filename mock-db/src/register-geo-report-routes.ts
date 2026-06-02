import type { Express, Request, Response } from 'express'
import { mapGeoAnalysis } from './mappers.js'
import { query } from './db.js'
import { generateGeoReportHtml } from './generate-geo-report-html.js'
import {
  ensureGeoReportSchema,
  getBrandingById,
  getDefaultBranding,
  logBrandingChange,
  mapReportBranding,
  newId,
} from './geo-report-schema.js'

function userId(req: Request): string | null {
  return (req.headers['x-user-id'] as string) ?? null
}

async function requirePlatformAdmin(req: Request, res: Response): Promise<string | null> {
  const uid = userId(req)
  if (!uid) {
    res.status(401).json({ error: 'X-User-Id required' })
    return null
  }
  const user = await query(`SELECT role FROM users WHERE id = $1`, [uid])
  if (user.rows[0]?.role !== 'platform_admin') {
    res.status(403).json({ error: '需要平台管理员权限' })
    return null
  }
  return uid
}

async function loadAnalysisForReport(analysisId: string) {
  const { rows } = await query(
    `SELECT g.*, b.name AS brand_name FROM geo_analyses g JOIN brands b ON b.id = g.brand_id WHERE g.id = $1`,
    [analysisId],
  )
  if (!rows[0]) return null
  return mapGeoAnalysis(rows[0])
}

export async function registerGeoReportRoutes(app: Express) {
  await ensureGeoReportSchema()

  app.get('/api/geo-report-branding', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const { rows } = await query(
      `SELECT * FROM geo_report_branding WHERE status = 'active' ORDER BY is_default DESC, name`,
    )
    res.json(rows.map((r) => mapReportBranding(r as Parameters<typeof mapReportBranding>[0])))
  })

  app.get('/api/geo-report-branding/all', async (req, res) => {
    const adminId = await requirePlatformAdmin(req, res)
    if (!adminId) return
    const { rows } = await query(`SELECT * FROM geo_report_branding ORDER BY is_default DESC, name`)
    res.json(rows.map((r) => mapReportBranding(r as Parameters<typeof mapReportBranding>[0])))
  })

  app.post('/api/geo-report-branding', async (req, res) => {
    const adminId = await requirePlatformAdmin(req, res)
    if (!adminId) return
    const b = req.body as {
      name: string
      logoUrl?: string
      contactInfo?: string
      footerText?: string
      watermarkText?: string
      isDefault?: boolean
    }
    const id = newId('grb')
    if (b.isDefault) {
      await query(`UPDATE geo_report_branding SET is_default = FALSE`)
    }
    await query(
      `INSERT INTO geo_report_branding (id, name, logo_url, contact_info, footer_text, watermark_text, is_default)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [
        id,
        b.name,
        b.logoUrl ?? null,
        b.contactInfo ?? null,
        b.footerText ?? null,
        b.watermarkText ?? null,
        b.isDefault ?? false,
      ],
    )
    await logBrandingChange(id, 'create', adminId, `创建标识：${b.name}`)
    const row = await getBrandingById(id)
    res.status(201).json(row)
  })

  app.patch('/api/geo-report-branding/:id', async (req, res) => {
    const adminId = await requirePlatformAdmin(req, res)
    if (!adminId) return
    const b = req.body as {
      name?: string
      logoUrl?: string
      contactInfo?: string
      footerText?: string
      watermarkText?: string
      isDefault?: boolean
      status?: 'active' | 'disabled'
    }
    if (b.isDefault) {
      await query(`UPDATE geo_report_branding SET is_default = FALSE`)
    }
    await query(
      `UPDATE geo_report_branding SET
         name = COALESCE($1, name),
         logo_url = COALESCE($2, logo_url),
         contact_info = COALESCE($3, contact_info),
         footer_text = COALESCE($4, footer_text),
         watermark_text = COALESCE($5, watermark_text),
         is_default = COALESCE($6, is_default),
         status = COALESCE($7, status),
         updated_at = NOW()
       WHERE id = $8`,
      [
        b.name ?? null,
        b.logoUrl ?? null,
        b.contactInfo ?? null,
        b.footerText ?? null,
        b.watermarkText ?? null,
        b.isDefault ?? null,
        b.status ?? null,
        req.params.id,
      ],
    )
    await logBrandingChange(req.params.id, 'update', adminId, `更新标识配置`)
    res.json(await getBrandingById(req.params.id))
  })

  app.get('/api/geo-report-branding/logs', async (req, res) => {
    const adminId = await requirePlatformAdmin(req, res)
    if (!adminId) return
    const { rows } = await query(
      `SELECT l.*, b.name AS branding_name, u.display_name AS operator_name
       FROM geo_report_branding_logs l
       LEFT JOIN geo_report_branding b ON b.id = l.branding_id
       LEFT JOIN users u ON u.id = l.operator_id
       ORDER BY l.created_at DESC LIMIT 100`,
    )
    res.json(
      rows.map((r) => {
        const row = r as Record<string, unknown>
        return {
          id: row.id,
          brandingId: row.branding_id,
          brandingName: row.branding_name,
          action: row.action,
          operatorId: row.operator_id,
          operatorName: row.operator_name,
          detail: row.detail,
          createdAt: String(row.created_at),
        }
      }),
    )
  })

  app.get('/api/geo-report-downloads', async (req, res) => {
    const adminId = await requirePlatformAdmin(req, res)
    if (!adminId) return
    const analysisId = req.query.analysisId as string | undefined
    let sql = `
      SELECT d.*, g.brand_id, b.name AS brand_name, u.display_name AS user_name
      FROM geo_report_downloads d
      JOIN geo_analyses g ON g.id = d.analysis_id
      JOIN brands b ON b.id = g.brand_id
      JOIN users u ON u.id = d.user_id
    `
    const params: unknown[] = []
    if (analysisId) {
      params.push(analysisId)
      sql += ` WHERE d.analysis_id = $1`
    }
    sql += ` ORDER BY d.created_at DESC LIMIT 200`
    const { rows } = await query(sql, params)
    res.json(
      rows.map((r) => {
        const row = r as Record<string, unknown>
        return {
          id: row.id,
          analysisId: row.analysis_id,
          brandName: row.brand_name,
          userId: row.user_id,
          userName: row.user_name,
          brandingId: row.branding_id,
          brandingSnapshot: row.branding_snapshot,
          createdAt: String(row.created_at),
        }
      }),
    )
  })

  app.post('/api/geo-analyses/:id/download', async (req, res) => {
    const uid = userId(req)
    if (!uid) {
      res.status(401).json({ error: 'X-User-Id required' })
      return
    }
    const analysis = await loadAnalysisForReport(req.params.id)
    if (!analysis) {
      res.status(404).json({ error: '分析不存在' })
      return
    }
    if (analysis.status !== 'success' && analysis.status !== 'partial_success') {
      res.status(400).json({ error: '报告尚未生成完成' })
      return
    }

    const user = await query(`SELECT role FROM users WHERE id = $1`, [uid])
    const isAdmin = user.rows[0]?.role === 'platform_admin'
    if (!isAdmin) {
      const owner = await query(`SELECT publisher_id FROM geo_analyses WHERE id = $1`, [req.params.id])
      if (owner.rows[0]?.publisher_id !== uid) {
        res.status(403).json({ error: '无权下载' })
        return
      }
    }

    const brandingId = (req.body as { brandingId?: string }).brandingId
    const branding =
      (brandingId ? await getBrandingById(brandingId) : null) ?? (await getDefaultBranding())
    if (!branding) {
      res.status(500).json({ error: '未配置报告标识' })
      return
    }

    const snapshot = {
      id: branding.id,
      name: branding.name,
      logoUrl: branding.logoUrl,
      contactInfo: branding.contactInfo,
      footerText: branding.footerText,
      watermarkText: branding.watermarkText,
    }

    const downloadId = newId('grd')
    await query(
      `INSERT INTO geo_report_downloads (id, analysis_id, user_id, branding_id, branding_snapshot)
       VALUES ($1,$2,$3,$4,$5)`,
      [downloadId, req.params.id, uid, branding.id, JSON.stringify(snapshot)],
    )
    await query(`UPDATE geo_analyses SET downloaded_at = NOW() WHERE id = $1`, [req.params.id])

    res.json({
      downloadId,
      branding: snapshot,
      reportUrl: `/api/geo-analyses/${req.params.id}/report.pdf?brandingId=${branding.id}`,
    })
  })

  app.get('/api/geo-analyses/:id/report.pdf', async (req, res) => {
    const analysis = await loadAnalysisForReport(req.params.id)
    if (!analysis) {
      res.status(404).send('Not found')
      return
    }
    if (analysis.status !== 'success' && analysis.status !== 'partial_success') {
      res.status(400).send('Report not ready')
      return
    }

    const brandingId = req.query.brandingId as string | undefined
    const branding =
      (brandingId ? await getBrandingById(brandingId) : null) ?? (await getDefaultBranding())
    if (!branding) {
      res.status(500).send('Branding not configured')
      return
    }

    const html = generateGeoReportHtml(analysis, branding)
    const filename = `GEO报告-${analysis.brandName}-${analysis.id}.html`
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(filename)}"`)
    res.send(html)
  })
}
