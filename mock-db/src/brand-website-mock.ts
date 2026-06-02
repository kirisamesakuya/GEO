import { suggestBrandFields } from './brand-ai-mock.js'

export type WebsitePageSnippet = {
  label: string
  snippet: string
}

export type BrandWebsiteFetchResult = {
  website: string
  name: string
  industry: string
  city: string
  businessDescription: string
  competitors: string
  keywords: string
  reasoning: string
  sources: WebsitePageSnippet[]
}

export function normalizeWebsiteUrl(raw: string): string {
  let s = raw.trim()
  if (!s) {
    throw new Error('请输入官网地址')
  }
  if (!/^https?:\/\//i.test(s)) {
    s = `https://${s}`
  }
  let url: URL
  try {
    url = new URL(s)
  } catch {
    throw new Error('网址格式不正确，请检查是否包含域名')
  }
  if (!url.hostname.includes('.')) {
    throw new Error('网址格式不正确')
  }
  return url.toString().replace(/\/$/, '')
}

type SiteProfile = {
  name: string
  industry: string
  city: string
  businessDescription: string
  competitors: string
  sources: WebsitePageSnippet[]
}

function profileFromHost(website: string, host: string, path: string): SiteProfile {
  const h = `${host}${path}`.toLowerCase()

  if (/dental|tooth|kouqiang|口腔|yiaya|orthodont|种植牙|矫正/.test(h)) {
    const city = /shanghai|上海/.test(h)
      ? '上海'
      : /hangzhou|杭州/.test(h)
        ? '杭州'
        : /beijing|北京/.test(h)
          ? '北京'
          : '南京'
    const name = /某某|demo|example/.test(h)
      ? '南京某某口腔'
      : `${city}优齿口腔`
    return {
      name,
      industry: '医美/口腔',
      city,
      businessDescription: '牙齿矫正、隐形矫正、种植牙、儿童齿科、洗牙与口腔保健',
      competitors: `某连锁口腔（${city}）, 某本地牙科诊所`,
      sources: [
        { label: '首页', snippet: `${name} · 专注隐形矫正与种植牙，预约到店享免费口腔检查` },
        { label: '服务项目', snippet: '隐形矫正 | 传统矫正 | 种植牙 | 儿童齿科 | 洗牙美白' },
        { label: '关于我们', snippet: `位于${city}，医师团队 10+ 年临床经验，服务本地家庭与职场人群` },
      ],
    }
  }

  if (/edu|教育|xue|school|培训|academy/.test(h)) {
    const city = /hangzhou|杭州/.test(h) ? '杭州' : /beijing|北京/.test(h) ? '北京' : '上海'
    const name = host.split('.')[0].replace(/www|-/g, '') || '启智教育'
    const display = name.length > 2 ? `${name.slice(0, 1).toUpperCase()}${name.slice(1)}教育` : '启智教育'
    return {
      name: display,
      industry: '教育',
      city,
      businessDescription: 'K12 学科辅导、升学规划、素质教育与一对一答疑',
      competitors: `某全国教育连锁, 某${city}本地机构`,
      sources: [
        { label: '首页', snippet: `${display} · ${city}课外辅导与升学规划` },
        { label: '课程体系', snippet: '小学同步 | 中考冲刺 | 国际课程咨询' },
        { label: '师资介绍', snippet: '全职教研团队，平均教龄 8 年' },
      ],
    }
  }

  if (/saas|cloud|ai|tech|software|客服|agentsyun/.test(h)) {
    const city = /shenzhen|深圳/.test(h) ? '深圳' : /beijing|北京/.test(h) ? '北京' : '上海'
    const name = /agentsyun|agent/.test(h) ? 'Agent云' : '云启科技'
    return {
      name,
      industry: '企业服务/SaaS',
      city,
      businessDescription: '企业级 AI 客服、知识库问答、营销自动化与算力服务',
      competitors: '头部 SaaS 客服厂商 A, 区域集成商 B',
      sources: [
        { label: '产品页', snippet: 'AI 客服 · 知识库 · 工作流编排 · 开放 API' },
        { label: '解决方案', snippet: '电商、金融、本地生活等多行业落地案例' },
        { label: '价格', snippet: '按席位与调用量计费，支持试用与私有化部署' },
      ],
    }
  }

  const slug = host.replace(/^www\./, '').split('.')[0]
  const name = slug.length >= 2 ? slug.charAt(0).toUpperCase() + slug.slice(1) : '示例品牌'
  return {
    name,
    industry: '本地生活服务',
    city: '南京',
    businessDescription: '本地生活服务与到店预约，具体业务以官网展示为准',
    competitors: '同行业头部品牌 A, 区域竞品 B',
    sources: [
      { label: '首页', snippet: `已从 ${website} 识别品牌主体与业务概览（演示 Mock）` },
      { label: '服务', snippet: '服务项目与价格区间需人工核对后用于 GEO 投放' },
    ],
  }
}

export function fetchBrandFromWebsite(rawUrl: string): BrandWebsiteFetchResult {
  const website = normalizeWebsiteUrl(rawUrl)
  const url = new URL(website)
  const profile = profileFromHost(website, url.hostname, url.pathname)

  const ai = suggestBrandFields({
    name: profile.name,
    industry: profile.industry,
    city: profile.city,
    businessDescription: profile.businessDescription,
    competitors: profile.competitors,
  })

  return {
    website,
    name: profile.name,
    industry: ai.industry,
    city: ai.city,
    businessDescription: profile.businessDescription,
    competitors: profile.competitors,
    keywords: ai.keywords,
    reasoning: `已从官网 ${url.hostname} 抓取 ${profile.sources.length} 处页面摘要，并结合行业模板生成关键词（演示环境，非真实爬虫）。${ai.reasoning}`,
    sources: profile.sources,
  }
}
