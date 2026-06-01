import type { UserRole } from '@/types'

export type AnalyticsEventName =
  | 'publisher_register'
  | 'publisher_login'
  | 'provider_register'
  | 'provider_login'
  | 'provider_onboarding_submit'
  | 'brand_create'
  | 'brand_update'
  | 'compute_grant'
  | 'compute_insufficient'
  | 'recharge_click'
  | 'geo_analysis_start'
  | 'geo_analysis_success'
  | 'geo_analysis_fail'
  | 'ai_plan_generate'
  | 'ai_plan_apply'
  | 'project_create'
  | 'project_view'
  | 'task_publish'
  | 'task_withdraw'
  | 'task_accept_click'
  | 'quote_submit'
  | 'deliverable_submit'
  | 'task_accept'
  | 'task_revision'
  | 'dispute_create'
  | 'admin_provider_approve'
  | 'admin_provider_reject'
  | 'admin_dispute_resolve'

export interface AnalyticsPayload {
  user_id?: string
  role?: UserRole
  brand_id?: string
  project_id?: string
  task_id?: string
  analysis_id?: string
  [key: string]: string | number | boolean | undefined
}

const STORAGE_KEY = 'geo_mvp_analytics'

export function trackEvent(eventName: AnalyticsEventName, payload: AnalyticsPayload = {}) {
  const row = {
    event_name: eventName,
    ...payload,
    created_at: new Date().toISOString(),
  }
  if (import.meta.env.DEV) {
    console.info('[analytics]', row)
  }
  try {
    const prev = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as unknown[]
    const next = [...prev, row].slice(-500)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    /* ignore quota */
  }
}

export function getAnalyticsLog(): unknown[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as unknown[]
  } catch {
    return []
  }
}
