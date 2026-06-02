export type WebsiteOrderStatus =
  | 'draft'
  | 'material_submitted'
  | 'ai_generating'
  | 'pending_confirm'
  | 'generate_failed'
  | 'revision_requested'
  | 'deploy_requested'
  | 'internal_processing'
  | 'deployed'
  | 'acceptance_pending'
  | 'completed'
  | 'need_material'

const LABELS: Record<string, string> = {
  draft: '草稿',
  material_submitted: '已提交材料',
  ai_generating: 'AI 生成中',
  pending_confirm: '待确认预览',
  generate_failed: '生成失败',
  revision_requested: '修改中',
  deploy_requested: '待部署',
  internal_processing: '内部处理',
  deployed: '已部署',
  acceptance_pending: '待验收',
  completed: '已完成',
  need_material: '待补充材料',
}

export function websiteOrderStatusLabel(status: string): string {
  return LABELS[status] ?? status
}

export function websiteOrderStatusTone(
  status: string,
): 'default' | 'warning' | 'success' | 'danger' | 'info' {
  switch (status) {
    case 'completed':
    case 'deployed':
    case 'acceptance_pending':
      return 'success'
    case 'generate_failed':
      return 'danger'
    case 'ai_generating':
    case 'internal_processing':
    case 'revision_requested':
      return 'info'
    case 'pending_confirm':
    case 'deploy_requested':
    case 'material_submitted':
    case 'need_material':
      return 'warning'
    default:
      return 'default'
  }
}
