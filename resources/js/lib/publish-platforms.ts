export const PUBLISH_PLATFORMS = [
  { value: 'wechat', label: '微信公众号' },
  { value: 'zhihu', label: '知乎' },
  { value: 'baidu', label: '百家号' },
  { value: 'xiaohongshu', label: '小红书' },
  { value: 'toutiao', label: '头条号' },
] as const

export const ARTICLE_STYLES = [
  { value: '专业', label: '专业科普' },
  { value: '种草', label: '种草推荐' },
  { value: '测评', label: '客观测评' },
  { value: '问答', label: '问答体' },
] as const

export function platformLabel(code: string): string {
  return PUBLISH_PLATFORMS.find((p) => p.value === code)?.label ?? code
}
