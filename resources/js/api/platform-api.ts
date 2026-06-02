import { api } from '@/api/client'
import type {
  ConfigChangeLog,
  PlatformConfigCategory,
  PlatformConfigItem,
  ProviderResource,
  ProviderResourceType,
  User,
} from '@/types'

export const platformApi = {
  listConfig: (category?: PlatformConfigCategory) =>
    api.get<PlatformConfigItem[]>(
      category ? `/platform/config?category=${category}` : '/platform/config',
    ),

  configLogs: () => api.get<ConfigChangeLog[]>('/platform/config/logs'),

  createConfig: (body: {
    category: PlatformConfigCategory
    name: string
    payload?: Record<string, unknown>
  }) => api.post<PlatformConfigItem>('/platform/config', body),

  updateConfig: (
    id: string,
    body: { name?: string; payload?: Record<string, unknown>; status?: 'active' | 'disabled' },
  ) => api.patch<PlatformConfigItem>(`/platform/config/${id}`, body),

  setUserDisabled: (userId: string, disabled: boolean) =>
    api.patch<User>(`/users/${userId}/disabled`, { disabled }),

  interveneTask: (taskId: string, reason: string) =>
    api.post<import('@/types').Task>(`/tasks/${taskId}/intervene`, { reason }),
}

export const providerResourcesApi = {
  list: () => api.get<ProviderResource[]>('/provider/resources'),
  create: (body: {
    resourceType?: ProviderResourceType
    mediaPlatform?: string
    mediaAttribute?: string
    name: string
    logoUrl?: string
    url?: string
    priceRange?: string
    note?: string
  }) => api.post<ProviderResource>('/provider/resources', body),
  update: (
    id: string,
    body: {
      resourceType?: ProviderResourceType
      mediaPlatform?: string
      mediaAttribute?: string
      name?: string
      logoUrl?: string
      url?: string
      priceRange?: string
      note?: string
      status?: 'active' | 'disabled'
    },
  ) => api.patch<ProviderResource>(`/provider/resources/${id}`, body),
}
