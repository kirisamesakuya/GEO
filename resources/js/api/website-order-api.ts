import { api } from '@/api/client'

export interface WebsiteOrder {
  id: string
  brandId: string
  brandName?: string
  publisherId: string
  publisherName?: string
  assigneeAdminId?: string
  assigneeName?: string
  pageType: string
  pageGoal: string
  status: string
  materials: Record<string, unknown>
  previewHtml?: string
  previewUrl?: string
  previewConfirmedAt?: string
  deployRequirements: Record<string, unknown>
  deployedUrl?: string
  deployScreenshotUrl?: string
  deliveryNote?: string
  generateError?: string
  createdAt: string
  updatedAt: string
  revisions?: Array<{ id: string; content: string; createdAt: string }>
}

function resolveApiBase(): string {
  const raw = import.meta.env.VITE_MOCK_API_URL as string | undefined
  if (!raw?.trim()) return '/api'
  const trimmed = raw.replace(/\/+$/, '')
  if (trimmed.endsWith('/api')) return trimmed
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return `${trimmed}/api`
  return trimmed
}

/** iframe / 新窗口预览地址（含 mock-db 直连场景） */
export function websiteOrderPreviewSrc(orderId: string): string {
  const base = resolveApiBase()
  const path = `/website-orders/${orderId}/preview`
  if (base.startsWith('http')) return `${base}${path}`
  return `${base}${path}`
}

export const websiteOrderApi = {
  list: () => api.get<WebsiteOrder[]>('/website-orders'),

  get: (id: string) =>
    api.get<WebsiteOrder & { revisions: Array<{ id: string; content: string; createdAt: string }> }>(
      `/website-orders/${id}`,
    ),

  create: (body: {
    brandId: string
    pageType: string
    pageGoal: string
    materials?: Record<string, unknown>
    generate?: boolean
  }) => api.post<WebsiteOrder>('/website-orders', body),

  uploadMaterials: (
    id: string,
    body: {
      copyText?: string
      referenceUrl?: string
      contactInfo?: string
      fileName?: string
      fileSize?: number
      autoGenerate?: boolean
    },
  ) => api.post<WebsiteOrder>(`/website-orders/${id}/materials`, body),

  generate: (id: string) => api.post<WebsiteOrder>(`/website-orders/${id}/generate`, {}),

  confirmPreview: (id: string) =>
    api.post<WebsiteOrder>(`/website-orders/${id}/confirm-preview`, {}),

  addRevision: (id: string, content: string) =>
    api.post<{ id: string }>(`/website-orders/${id}/revisions`, { content }),

  submitDeployRequest: (
    id: string,
    body: { domain?: string; environment?: string; deadline?: string; notes?: string },
  ) => api.post<WebsiteOrder>(`/website-orders/${id}/deploy-request`, body),

  accept: (id: string) => api.post<WebsiteOrder>(`/website-orders/${id}/accept`, {}),

  assign: (id: string, assigneeAdminId: string) =>
    api.post<WebsiteOrder>(`/website-orders/${id}/assign`, { assigneeAdminId }),

  deployResult: (
    id: string,
    body: {
      success: boolean
      deployedUrl?: string
      screenshotUrl?: string
      deliveryNote?: string
      failReason?: string
    },
  ) => api.post<WebsiteOrder>(`/website-orders/${id}/deploy-result`, body),

  regeneratePreview: (id: string) =>
    api.post<WebsiteOrder>(`/website-orders/${id}/regenerate-preview`, {}),

  needMaterial: (id: string, message: string) =>
    api.post<WebsiteOrder>(`/website-orders/${id}/need-material`, { message }),
}
