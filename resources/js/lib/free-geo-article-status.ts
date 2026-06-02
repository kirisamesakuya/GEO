export function freeGeoPublishStatusLabel(status?: string | null) {
  switch (status) {
    case 'pending':
      return '待发布'
    case 'executing':
      return '发布中'
    case 'success':
      return '已发布'
    case 'failed':
      return '发布失败'
    default:
      return '未发布'
  }
}

export function freeGeoStatusBadge(status: string, hermesStatus?: string | null) {
  if (status === 'converted_task') return { label: '已转任务', tone: 'success' as const }
  if (hermesStatus) return { label: freeGeoPublishStatusLabel(hermesStatus), tone: hermesStatus === 'failed' ? 'danger' as const : 'success' as const }
  if (status === 'generating') return { label: '生成中', tone: 'info' as const }
  if (status === 'pending_publish') return { label: '待发布', tone: 'warning' as const }
  if (status === 'saved' || status === 'edited') return { label: '已保存', tone: 'success' as const }
  if (status === 'generated') return { label: '已生成', tone: 'success' as const }
  if (status === 'failed') return { label: '生成失败', tone: 'danger' as const }
  return { label: '草稿', tone: 'secondary' as const }
}

