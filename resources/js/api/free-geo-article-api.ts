import { api } from '@/api/client'
import type { FreeGeoArticle, FreeGeoArticleDetail } from '@/types'

export const freeGeoArticleApi = {
  list: (params?: { status?: string }) =>
    api.get<FreeGeoArticle[]>('/free-geo-articles' + (params?.status ? `?status=${params.status}` : '')),

  create: (body: {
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
  }) => api.post<FreeGeoArticle>('/free-geo-articles', body),

  get: (id: string) => api.get<FreeGeoArticleDetail>(`/free-geo-articles/${id}`),

  generate: (id: string) => api.post<FreeGeoArticle>(`/free-geo-articles/${id}/generate`, {}),

  save: (
    id: string,
    body: { title: string; bodyMarkdown: string; summary?: string; keywords?: string[] },
  ) =>
    api.post<FreeGeoArticleDetail>(`/free-geo-articles/${id}/save`, {
      title: body.title,
      bodyMarkdown: body.bodyMarkdown,
      summary: body.summary,
      keywords: body.keywords,
    }),

  schedulePublish: (
    id: string,
    body: { boundAccountId: string; publishAt?: string },
  ) => api.post<FreeGeoArticle>(`/free-geo-articles/${id}/schedule-publish`, body),

  convertTask: (id: string) => api.post<{ taskId: string }>(`/free-geo-articles/${id}/convert-task`, {}),
}

