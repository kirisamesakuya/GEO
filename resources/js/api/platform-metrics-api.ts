import { api } from '@/api/client'

export type PlatformMetricsPeriod = 'today' | '7d' | 'all'

export interface PlatformMetrics {
  period: PlatformMetricsPeriod
  publishers: number
  brands: number
  freeArticles: number
  geoAnalyses: number
  reportDownloads: number
  websiteOrders: number
  hermesPending: number
  hermesSuccess: number
  hermesFailed: number
  websitePendingInternal: number
  websiteDeployed: number
  websitePendingAccept: number
}

export const platformMetricsApi = {
  get: (period: PlatformMetricsPeriod = 'all') =>
    api.get<PlatformMetrics>(`/platform/metrics?period=${period}`),
}
