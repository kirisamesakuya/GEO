import type { PricingMode, TaskStatus, UserRole } from '@/types'

export const TASK_STATUS_LABELS: Record<
  TaskStatus,
  { publisher: string; provider: string; platform: string }
> = {
  draft: { publisher: '草稿', provider: '不可见', platform: '草稿' },
  generating: { publisher: '生成中', provider: '不可见', platform: '生成中' },
  pending_confirm: { publisher: '待确认', provider: '不可见', platform: '待确认' },
  confirmed: { publisher: '已确认', provider: '不可见', platform: '已确认' },
  hermes_pending: { publisher: '待发布', provider: '不可见', platform: 'Hermes 待发布' },
  publishing: { publisher: '发布中', provider: '不可见', platform: '发布中' },
  published: { publisher: '已发布', provider: '不可见', platform: '已发布' },
  publish_failed: { publisher: '发布失败', provider: '不可见', platform: '发布失败' },
  failed: { publisher: '生成失败', provider: '不可见', platform: '生成失败' },
  open: { publisher: '待接单', provider: '可接单', platform: '待接单' },
  quoted: { publisher: '待选接单方', provider: '已报价', platform: '待确认报价' },
  assigned: { publisher: '已接单', provider: '已接单', platform: '已分配' },
  delivering: { publisher: '交付中', provider: '制作中', platform: '交付中' },
  submitted: { publisher: '待验收', provider: '等待甲方验收', platform: '待验收' },
  revision: { publisher: '返修中', provider: '返修中', platform: '返修中' },
  accepted: { publisher: '已验收', provider: '验收通过', platform: '已验收' },
  settlement: { publisher: '结算中', provider: '结算中', platform: '结算中' },
  completed: { publisher: '已完成', provider: '已完成', platform: '已完成' },
  cancelled: { publisher: '已取消', provider: '已取消', platform: '已取消' },
  dispute: { publisher: '平台介入中', provider: '平台介入中', platform: '争议中' },
}

export function statusLabel(status: TaskStatus, role: UserRole): string {
  const map = TASK_STATUS_LABELS[status]
  if (role === 'publisher') return map.publisher
  if (role === 'provider') return map.provider
  return map.platform
}

export type StatusTone = 'default' | 'warning' | 'success' | 'danger' | 'info'

export function statusTone(status: TaskStatus): StatusTone {
  switch (status) {
    case 'generating':
    case 'hermes_pending':
    case 'publishing':
      return 'info'
    case 'pending_confirm':
    case 'confirmed':
      return 'warning'
    case 'published':
    case 'accepted':
    case 'completed':
      return 'success'
    case 'publish_failed':
    case 'failed':
      return 'danger'
    case 'open':
    case 'quoted':
      return 'info'
    case 'delivering':
    case 'assigned':
      return 'default'
    case 'submitted':
      return 'warning'
    case 'revision':
      return 'warning'
    case 'cancelled':
      return 'default'
    case 'dispute':
      return 'danger'
    default:
      return 'default'
  }
}

export function publisherActions(status: TaskStatus, _pricingMode: PricingMode): string[] {
  switch (status) {
    case 'draft':
      return ['编辑', '发布', '删除']
    case 'open':
      return ['撤回', '编辑']
    case 'quoted':
      return ['选择接单方', '拒绝报价']
    case 'assigned':
      return ['查看接单方', '取消申请']
    case 'delivering':
      return ['看进度', '沟通']
    case 'submitted':
      return ['验收通过', '返回修改', '平台介入']
    case 'revision':
      return ['查看返修进度', '平台介入']
    case 'dispute':
      return ['补充证据']
    default:
      return ['查看']
  }
}

export function providerActions(
  status: TaskStatus,
  pricingMode: PricingMode,
): string[] {
  if (status === 'open') {
    return pricingMode === 'fixed' ? ['立即接单'] : ['提交报价']
  }
  switch (status) {
    case 'quoted':
      return ['修改报价', '撤回报价']
    case 'assigned':
      return ['开始制作']
    case 'delivering':
    case 'revision':
      return ['提交交付物']
    case 'dispute':
      return ['补充证据']
    default:
      return ['查看']
  }
}
