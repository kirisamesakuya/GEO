/** 媒体资源 — 账号/渠道属性（与发布平台 mediaPlatform 区分） */
export const PROVIDER_MEDIA_ATTRIBUTES = [
  {
    id: 'state_media',
    label: '官媒',
    desc: '党媒、央媒、地方主流媒体及所属新媒体矩阵',
  },
  {
    id: 'association',
    label: '协会',
    desc: '行业协会、学会、商会、产业联盟等组织主体',
  },
  {
    id: 'self_media',
    label: '自媒体',
    desc: '个人或团队运营的公开账号、专栏',
  },
  {
    id: 'agency',
    label: '机构 / MCN',
    desc: '传媒公司、代运营机构、MCN 签约账号',
  },
  {
    id: 'kol',
    label: '达人 / KOL',
    desc: '具备稳定粉丝与带货/种草能力的达人账号',
  },
  {
    id: 'vertical',
    label: '垂类专业号',
    desc: '深耕单一行业或品类的专业内容账号',
  },
] as const

export type ProviderMediaAttributeId = (typeof PROVIDER_MEDIA_ATTRIBUTES)[number]['id']

const LEGACY_ATTRIBUTE_LABELS: Record<string, string> = {
  official: '官媒',
}

export function mediaAttributeLabel(id?: string): string {
  if (!id) return '—'
  if (LEGACY_ATTRIBUTE_LABELS[id]) return LEGACY_ATTRIBUTE_LABELS[id]
  return PROVIDER_MEDIA_ATTRIBUTES.find((a) => a.id === id)?.label ?? id
}

export function mediaAttributeDesc(id?: string): string | undefined {
  if (!id) return undefined
  const normalized = id === 'official' ? 'state_media' : id
  return PROVIDER_MEDIA_ATTRIBUTES.find((a) => a.id === normalized)?.desc
}
