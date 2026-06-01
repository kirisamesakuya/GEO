import { api } from '@/api/client'
import type { Project, Task } from '@/types'

export const demoApi = {
  createProject: (body: {
    name: string
    brandId: string
    startDate: string
    endDate: string
    totalBudget: number
    city?: string
    industry?: string
  }) => api.post<Project>('/projects', body),

  updateTask: (
    taskId: string,
    body: {
      type?: string
      title?: string
      description?: string
      budget?: number
      pricingMode?: string
      dueDate?: string
      scheduledDate?: string
      acceptanceCriteria?: string[]
    },
  ) => api.patch<Task>(`/tasks/${taskId}`, body),

  deleteTask: (taskId: string) => api.delete<{ ok: boolean }>(`/tasks/${taskId}`),

  archiveProject: (projectId: string) =>
    api.patch<Project>(`/projects/${projectId}`, { status: 'archived' }),

  createTask: (body: {
    projectId: string
    type: string
    title: string
    description: string
    budget: number
    pricingMode: string
    dueDate: string
    scheduledDate?: string
    acceptanceCriteria: string[]
    publish?: boolean
  }) => api.post<Task>('/tasks', body),

  publishTask: (taskId: string) => api.post<Task>(`/tasks/${taskId}/publish`),
  withdrawTask: (taskId: string) => api.post<Task>(`/tasks/${taskId}/withdraw`),
  acceptTask: (taskId: string) => api.post<Task>(`/tasks/${taskId}/accept`),
  submitQuote: (taskId: string, body: { amount: number; deliveryDays: number; message?: string }) =>
    api.post(`/tasks/${taskId}/quotes`, body),
  listQuotes: (taskId: string) =>
    api.get<
      Array<{
        id: string
        providerName: string
        amount: number
        deliveryDays: number
        message: string
      }>
    >(`/tasks/${taskId}/quotes`),
  acceptQuote: (taskId: string, quoteId: string) =>
    api.post<Task>(`/tasks/${taskId}/quotes/${quoteId}/accept`),
  startTask: (taskId: string) => api.post<Task>(`/tasks/${taskId}/start`),
  submitDeliverable: (taskId: string, body: { links?: string[]; note: string }) =>
    api.post<Task>(`/tasks/${taskId}/deliverables`, body),
  acceptDelivery: (taskId: string) => api.post<Task>(`/tasks/${taskId}/accept-delivery`),
  requestRevision: (taskId: string, reason: string) =>
    api.post<Task>(`/tasks/${taskId}/revision`, { reason }),
  createDispute: (taskId: string, note: string) =>
    api.post<Task>(`/tasks/${taskId}/dispute`, { note }),
  resolveDispute: (
    taskId: string,
    body: { resolution: 'completed' | 'revision' | 'cancelled'; reason: string },
  ) => api.post<Task>(`/tasks/${taskId}/resolve`, body),

  applyAiPlan: (projectId: string, geoAnalysisId: string) =>
    api.post<{ taskIds: string[]; count: number }>(`/ai-plans/${projectId}/apply`, {
      geoAnalysisId,
    }),

  submitOnboarding: (body: {
    displayName: string
    subjectType: string
    industryTags: string[]
    cities?: string[]
    contactName: string
    contactPhone: string
  }) => api.post('/onboarding', body),

  reviewOnboarding: (id: string, status: string, rejectReason?: string) =>
    api.patch(`/onboarding/${id}`, { status, rejectReason }),
}
