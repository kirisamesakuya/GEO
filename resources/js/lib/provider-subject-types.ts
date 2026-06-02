/** 接单端入驻 — 主体/身份类型 */
export const PROVIDER_SUBJECT_TYPES = [
  { id: 'self_media', label: '自媒体', desc: '个人号、专栏、短视频账号等' },
  { id: 'official', label: '官方媒体', desc: '品牌官号、机构认证账号' },
  { id: 'agency', label: '机构 / MCN', desc: '代运营团队、传媒公司' },
  { id: 'creator', label: '内容创作者', desc: '独立撰稿、测评、种草达人' },
  { id: 'media_owner', label: '媒体号主', desc: '垂直领域媒体、行业账号' },
] as const

export function subjectTypeLabel(id?: string): string {
  if (!id) return '—'
  return PROVIDER_SUBJECT_TYPES.find((t) => t.id === id)?.label ?? id
}
