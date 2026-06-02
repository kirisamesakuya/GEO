export type MediaPlatformGroup =
  | 'wechat_ecosystem'
  | 'short_video'
  | 'social_community'
  | 'self_publish'
  | 'portal_news'
  | 'state_media_matrix'
  | 'association_channel'
  | 'vertical'
  | 'finance'
  | 'tech_business'
  | 'other'

export interface MediaPlatformOption {
  id: string
  label: string
  group: MediaPlatformGroup
  defaultLogo?: string
}

export const MEDIA_PLATFORM_GROUP_LABELS: Record<MediaPlatformGroup, string> = {
  wechat_ecosystem: '微信生态',
  short_video: '短视频 / 直播',
  social_community: '社交 / 社区',
  self_publish: '自媒体创作与分发',
  portal_news: '综合门户 / 资讯',
  state_media_matrix: '央媒 / 党媒新媒体',
  association_channel: '协会 / 行业机构',
  vertical: '垂直行业',
  finance: '财经',
  tech_business: '科技 / 商业',
  other: '其他',
}

/** 中国市面主流内容发布与媒体平台（资源管理选用） */
export const PROVIDER_MEDIA_PLATFORMS: MediaPlatformOption[] = [
  // 微信生态
  { id: 'wechat', label: '微信公众号', group: 'wechat_ecosystem', defaultLogo: 'https://res.wx.qq.com/a/wx_fed/assets/res/NTI4MWU5.ico' },
  { id: 'wechat_channels', label: '微信视频号', group: 'wechat_ecosystem' },
  { id: 'wechat_work', label: '企业微信', group: 'wechat_ecosystem' },

  // 短视频 / 直播
  { id: 'douyin', label: '抖音', group: 'short_video', defaultLogo: 'https://www.douyin.com/favicon.ico' },
  { id: 'kuaishou', label: '快手', group: 'short_video' },
  { id: 'bilibili', label: '哔哩哔哩', group: 'short_video', defaultLogo: 'https://www.bilibili.com/favicon.ico' },
  { id: 'xigua', label: '西瓜视频', group: 'short_video' },
  { id: 'huya', label: '虎牙直播', group: 'short_video' },
  { id: 'douyu', label: '斗鱼直播', group: 'short_video' },
  { id: 'iqiyi', label: '爱奇艺', group: 'short_video' },
  { id: 'youku', label: '优酷', group: 'short_video' },

  // 社交 / 社区
  { id: 'weibo', label: '微博', group: 'social_community' },
  { id: 'zhihu', label: '知乎', group: 'social_community', defaultLogo: 'https://static.zhihu.com/heifetz/favicon.ico' },
  { id: 'xiaohongshu', label: '小红书', group: 'social_community', defaultLogo: 'https://www.xiaohongshu.com/favicon.ico' },
  { id: 'douban', label: '豆瓣', group: 'social_community' },
  { id: 'tieba', label: '百度贴吧', group: 'social_community' },
  { id: 'maimai', label: '脉脉', group: 'social_community' },

  // 自媒体创作与分发
  { id: 'toutiao', label: '今日头条 / 头条号', group: 'self_publish' },
  { id: 'baidu_baijia', label: '百家号', group: 'self_publish' },
  { id: 'tencent_news', label: '腾讯新闻 / 企鹅号', group: 'self_publish' },
  { id: 'netease', label: '网易号', group: 'self_publish' },
  { id: 'sohu', label: '搜狐号', group: 'self_publish' },
  { id: 'yidian', label: '一点资讯', group: 'self_publish' },
  { id: 'dayu', label: '大鱼号（UC）', group: 'self_publish' },
  { id: 'ifeng', label: '凤凰号', group: 'self_publish' },
  { id: 'jianshu', label: '简书', group: 'self_publish' },
  { id: 'csdn', label: 'CSDN', group: 'self_publish' },
  { id: 'ximalaya', label: '喜马拉雅', group: 'self_publish' },
  { id: 'qzone', label: 'QQ 空间', group: 'self_publish' },

  // 综合门户 / 资讯
  { id: 'sina_news', label: '新浪新闻', group: 'portal_news' },
  { id: 'thepaper', label: '澎湃新闻', group: 'portal_news' },
  { id: 'jiemian', label: '界面新闻', group: 'portal_news' },
  { id: 'guancha', label: '观察者网', group: 'portal_news' },
  { id: 'caixin', label: '财新网', group: 'portal_news' },
  { id: 'huanqiu', label: '环球网', group: 'portal_news' },

  // 央媒 / 党媒新媒体
  { id: 'people_app', label: '人民日报客户端', group: 'state_media_matrix' },
  { id: 'xinhua', label: '新华社客户端', group: 'state_media_matrix' },
  { id: 'cctv_news', label: '央视新闻', group: 'state_media_matrix' },
  { id: 'guangming', label: '光明日报客户端', group: 'state_media_matrix' },
  { id: 'china_daily', label: '中国日报', group: 'state_media_matrix' },
  { id: 'cctv_com', label: '央视网', group: 'state_media_matrix' },
  { id: 'gmw', label: '光明网', group: 'state_media_matrix' },

  // 协会 / 行业机构
  { id: 'association_site', label: '协会官网', group: 'association_channel' },
  { id: 'association_wechat', label: '协会微信公众号', group: 'association_channel' },
  { id: 'association_journal', label: '学会期刊 / 会刊', group: 'association_channel' },
  { id: 'industry_portal', label: '行业门户', group: 'association_channel' },

  // 垂直行业
  { id: 'dingxiang', label: '丁香园', group: 'vertical' },
  { id: 'haodf', label: '好大夫在线', group: 'vertical' },
  { id: 'autohome', label: '汽车之家', group: 'vertical' },
  { id: 'dongchedi', label: '懂车帝', group: 'vertical' },
  { id: 'dianping', label: '大众点评', group: 'vertical' },
  { id: 'meituan', label: '美团（商家号）', group: 'vertical' },
  { id: 'ctrip', label: '携程旅行', group: 'vertical' },
  { id: 'lianjia', label: '链家 / 贝壳', group: 'vertical' },

  // 财经
  { id: 'xueqiu', label: '雪球', group: 'finance' },
  { id: 'eastmoney', label: '东方财富', group: 'finance' },
  { id: 'cls', label: '财联社', group: 'finance' },
  { id: 'tonghuashun', label: '同花顺', group: 'finance' },

  // 科技 / 商业
  { id: '36kr', label: '36氪', group: 'tech_business' },
  { id: 'huxiu', label: '虎嗅', group: 'tech_business' },
  { id: 'tmtpost', label: '钛媒体', group: 'tech_business' },
  { id: 'sspai', label: '少数派', group: 'tech_business' },

  { id: 'other', label: '其他平台', group: 'other' },
]

const GROUP_ORDER: MediaPlatformGroup[] = [
  'wechat_ecosystem',
  'short_video',
  'social_community',
  'self_publish',
  'portal_news',
  'state_media_matrix',
  'association_channel',
  'vertical',
  'finance',
  'tech_business',
  'other',
]

export function groupedMediaPlatforms(): Array<{
  group: MediaPlatformGroup
  label: string
  items: MediaPlatformOption[]
}> {
  const map = new Map<MediaPlatformGroup, MediaPlatformOption[]>()
  for (const p of PROVIDER_MEDIA_PLATFORMS) {
    const list = map.get(p.group) ?? []
    list.push(p)
    map.set(p.group, list)
  }
  return GROUP_ORDER.filter((g) => map.has(g)).map((group) => ({
    group,
    label: MEDIA_PLATFORM_GROUP_LABELS[group],
    items: map.get(group)!,
  }))
}

export function mediaPlatformLabel(id?: string): string {
  if (!id) return '—'
  return PROVIDER_MEDIA_PLATFORMS.find((p) => p.id === id)?.label ?? id
}

export function defaultLogoForPlatform(id?: string): string {
  if (!id) return ''
  return PROVIDER_MEDIA_PLATFORMS.find((p) => p.id === id)?.defaultLogo ?? ''
}
