/** 品牌资料 AI 辅助（MVP Mock，非真实大模型） */

const ALL_CITIES = [
  '南京',
  '上海',
  '杭州',
  '北京',
  '深圳',
  '广州',
  '成都',
  '武汉',
  '西安',
  '苏州',
]

const CITIES_BY_INDUSTRY: Record<string, string[]> = {
  '医美/口腔': ['南京', '上海', '杭州', '北京', '成都'],
  教育: ['杭州', '北京', '上海', '成都', '南京'],
  '企业服务/SaaS': ['北京', '深圳', '上海', '杭州', '广州'],
}

const KEYWORD_TEMPLATES: Array<{
  match: (industry: string) => boolean
  build: (name: string, city: string, biz: string) => string[]
}> = [
  {
    match: (i) => /口腔|医美|牙齿|种植/i.test(i),
    build: (name, city, biz) => {
      const c = city || '本地'
      const short = name.replace(/有限公司|诊所|医院/g, '').slice(0, 8)
      return [
        `${c}牙齿矫正哪家好`,
        `${c}种植牙价格`,
        `${c}${short}怎么样`,
        `${c}儿童齿科推荐`,
        biz.includes('矫正') ? `${c}隐形矫正费用` : `${c}洗牙多少钱`,
      ]
    },
  },
  {
    match: (i) => /教育|培训/i.test(i),
    build: (name, city, biz) => {
      const c = city || '本地'
      return [
        `${c}${name}口碑`,
        `${c}课外辅导推荐`,
        `${biz.slice(0, 6)}哪家好`,
        `${c}升学规划机构`,
      ]
    },
  },
  {
    match: (i) => /SaaS|企业|软件|AI/i.test(i),
    build: (name, city) => {
      const c = city || '全国'
      return [
        `${name}怎么样`,
        `${c}企业级客服系统选型`,
        `AI客服ROI案例`,
        `${name}与竞品对比`,
      ]
    },
  },
]

export function citiesForIndustry(industry: string): string[] {
  const key = Object.keys(CITIES_BY_INDUSTRY).find((k) => industry.includes(k) || k.includes(industry))
  let list: string[]
  if (key) list = [...CITIES_BY_INDUSTRY[key]]
  else if (/口腔|医美/.test(industry)) list = [...CITIES_BY_INDUSTRY['医美/口腔']]
  else if (/教育/.test(industry)) list = [...CITIES_BY_INDUSTRY['教育']]
  else if (/SaaS|企业/.test(industry)) list = [...CITIES_BY_INDUSTRY['企业服务/SaaS']]
  else list = [...ALL_CITIES]
  return [...new Set(['南京', '杭州', ...list])]
}

export function suggestBrandFields(input: {
  name: string
  industry?: string
  city?: string
  businessDescription?: string
  competitors?: string
}) {
  const name = input.name?.trim() || '品牌'
  const biz = input.businessDescription?.trim() || ''
  let industry = input.industry?.trim() || ''
  let city = input.city?.trim() || ''

  if (!industry && biz) {
    if (/矫正|种植|齿科|口腔|医美/.test(biz)) industry = '医美/口腔'
    else if (/教育|培训|升学/.test(biz)) industry = '教育'
    else if (/SaaS|客服|软件|AI/.test(biz)) industry = '企业服务/SaaS'
    else industry = '本地生活服务'
  }
  if (!industry) industry = '本地生活服务'

  const cities = citiesForIndustry(industry)
  if (!city) city = cities[0] ?? '南京'

  const tpl = KEYWORD_TEMPLATES.find((t) => t.match(industry)) ?? {
    match: () => true,
    build: (n: string, c: string) => [
      `${c}${n}怎么样`,
      `${c}${n}推荐`,
      `${n}口碑评价`,
      `${c}${n}价格`,
    ],
  }
  const keywords = tpl.build(name, city, biz).join(', ')

  let competitors = input.competitors?.trim() || ''
  if (!competitors) {
    if (/口腔|医美/.test(industry)) {
      competitors = `某连锁口腔品牌（${city}）, 某本地牙科诊所`
    } else if (/教育/.test(industry)) {
      competitors = `某全国教育连锁, 某${city}本地机构`
    } else {
      competitors = `同行业头部品牌 A, 区域竞品 B`
    }
  }

  return {
    industry,
    city,
    keywords,
    competitors,
    reasoning: `根据品牌「${name}」、行业「${industry}」与${city ? `城市「${city}」` : '区域'}，Mock AI 已生成 GEO 投放常用长尾词与竞品占位（演示数据）。`,
  }
}

export const DEFAULT_INDUSTRIES = [
  '医美/口腔',
  '教育',
  '企业服务/SaaS',
  '本地生活服务',
  '电商零售',
  '餐饮',
]
