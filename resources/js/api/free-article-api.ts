import { api } from '@/api/client'
import type { FreeArticleBundle, HermesClient, HermesPublishTask, PlatformAccount } from '@/types'

export const freeArticleApi = {
  listAccounts: () => api.get<PlatformAccount[]>('/platform-accounts'),

  createAccount: (body: { platform: string; accountName: string; accountLabel?: string }) =>
    api.post<PlatformAccount>('/platform-accounts', body),

  create: (body: {
    brandId: string
    topic: string
    keywords?: string
    style?: string
    publishPlatform: string
    publishMode: 'immediate' | 'scheduled'
    publishAt?: string
    boundAccountId?: string
    acceptanceCriteria?: string[]
  }) => api.post<FreeArticleBundle>('/free-articles', body),

  get: (taskId: string) => api.get<FreeArticleBundle>(`/free-articles/${taskId}`),

  update: (
    taskId: string,
    body: {
      articleTitle?: string
      articleBody?: string
      publishPlatform?: string
      publishMode?: 'immediate' | 'scheduled'
      publishAt?: string
      boundAccountId?: string
    },
  ) => api.patch<FreeArticleBundle>(`/free-articles/${taskId}`, body),

  regenerate: (taskId: string) =>
    api.post<FreeArticleBundle>(`/free-articles/${taskId}/regenerate`, {}),

  confirm: (
    taskId: string,
    body: {
      boundAccountId: string
      publishPlatform?: string
      publishMode?: 'immediate' | 'scheduled'
      publishAt?: string
    },
  ) => api.post<FreeArticleBundle>(`/free-articles/${taskId}/confirm`, body),

  createHermesJob: (taskId: string) =>
    api.post<HermesPublishTask>(`/free-articles/${taskId}/hermes`, {}),

  accept: (taskId: string) => api.post<FreeArticleBundle>(`/free-articles/${taskId}/accept`, {}),
}

export const hermesApi = {
  listClients: () => api.get<HermesClient[]>('/hermes/clients'),

  listTasks: (status?: string) =>
    api.get<HermesPublishTask[]>(
      status && status !== 'all' ? `/hermes/tasks?status=${status}` : '/hermes/tasks',
    ),

  retry: (jobId: string) => api.post<HermesPublishTask>(`/hermes/tasks/${jobId}/retry`, {}),

  demoExecute: (jobId: string, fail?: boolean) =>
    api.post<HermesPublishTask>(`/hermes/tasks/${jobId}/demo/execute`, { fail: fail === true }),
}
