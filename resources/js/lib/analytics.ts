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
  | 'budget_recharge_click'
  | 'budget_recharge_sync'
  | 'geo_analysis_start'
  | 'geo_analysis_success'
  | 'geo_analysis_fail'
  | 'ai_plan_generate'
  | 'ai_plan_apply'
  | 'project_create'
  | 'project_view'
  | 'task_publish'
  | 'task_withdraw'
  | 'free_article_task_create'
  | 'paid_ad_task_create'
  | 'article_generate_success'
  | 'article_confirm'
  | 'hermes_publish_task_create'
  | 'hermes_publish_success'
  | 'hermes_publish_fail'
  | 'geo_report_download'
  | 'website_order_create'
  | 'website_material_upload'
  | 'website_ai_generate_success'
  | 'website_revision_submit'
  | 'website_deploy_request'
  | 'website_deploy_success'
  | 'website_order_accept'
  | 'miniapp_login'
  | 'miniapp_task_create'
  | 'miniapp_material_upload'
  | 'miniapp_report_open'
  | 'admin_order_assign'
  | 'admin_deploy_update'
  | 'admin_report_branding_update'
  | 'free_geo_article_page_view'
  | 'free_geo_article_list_view'
  | 'free_geo_article_create'
  | 'free_geo_article_generate_start'
  | 'free_geo_article_generate_success'
  | 'free_geo_article_generate_fail'
  | 'free_geo_article_save'
  | 'free_geo_article_regenerate'
  | 'free_geo_article_copy'
  | 'free_geo_article_download'
  | 'free_geo_article_schedule_publish'
  | 'free_geo_article_convert_task'
  | 'free_geo_article_start_geo_analysis'
  | 'admin_free_geo_article_view'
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
