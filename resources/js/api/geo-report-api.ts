import { api, getApiUserId } from '@/api/client'
import type { GeoReportBranding, GeoReportBrandingLog, GeoReportDownloadRecord } from '@/types'

function resolveApiBase(): string {
  const raw = import.meta.env.VITE_MOCK_API_URL as string | undefined
  if (!raw?.trim()) return '/api'
  const trimmed = raw.replace(/\/+$/, '')
  if (trimmed.endsWith('/api')) return trimmed
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return `${trimmed}/api`
  return trimmed
}

export const geoReportApi = {
  listBranding: () => api.get<GeoReportBranding[]>('/geo-report-branding'),

  listBrandingAll: () => api.get<GeoReportBranding[]>('/geo-report-branding/all'),

  createBranding: (body: {
    name: string
    logoUrl?: string
    contactInfo?: string
    footerText?: string
    watermarkText?: string
    isDefault?: boolean
  }) => api.post<GeoReportBranding>('/geo-report-branding', body),

  updateBranding: (
    id: string,
    body: {
      name?: string
      logoUrl?: string
      contactInfo?: string
      footerText?: string
      watermarkText?: string
      isDefault?: boolean
      status?: 'active' | 'disabled'
    },
  ) => api.patch<GeoReportBranding>(`/geo-report-branding/${id}`, body),

  brandingLogs: () => api.get<GeoReportBrandingLog[]>('/geo-report-branding/logs'),

  downloadLogs: (analysisId?: string) =>
    api.get<GeoReportDownloadRecord[]>(
      analysisId ? `/geo-report-downloads?analysisId=${analysisId}` : '/geo-report-downloads',
    ),

  requestDownload: (analysisId: string, brandingId?: string) =>
    api.post<{ downloadId: string; branding: GeoReportBranding; reportUrl: string }>(
      `/geo-analyses/${analysisId}/download`,
      { brandingId },
    ),

  async openReportDocument(analysisId: string, brandingId: string, autoprint = true) {
    const uid = getApiUserId()
    const url = `${resolveApiBase()}/geo-analyses/${analysisId}/report.pdf?brandingId=${encodeURIComponent(brandingId)}${autoprint ? '&autoprint=1' : ''}`
    const res = await fetch(url, {
      headers: uid ? { 'X-User-Id': uid } : {},
    })
    if (!res.ok) {
      throw new Error('无法打开报告文档')
    }
    const html = await res.text()
    const htmlWithPrint = autoprint
      ? html.replace(
          '</body>',
          '<script>window.addEventListener("load",()=>setTimeout(()=>window.print(),500))</script></body>',
        )
      : html
    const blob = new Blob([htmlWithPrint], { type: 'text/html;charset=utf-8' })
    const blobUrl = URL.createObjectURL(blob)
    const win = window.open(blobUrl, '_blank')
    if (!win) {
      URL.revokeObjectURL(blobUrl)
      throw new Error('请允许弹出窗口以下载报告')
    }
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000)
  },
}
