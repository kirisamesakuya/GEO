import { DEFAULT_INDUSTRIES, suggestBrandFields } from './brand-ai-mock.js'
import { fetchBrandFromWebsite as mockFetchFromWebsite } from './brand-website-mock.js'
import type { BrandWebsiteFetchResult } from './brand-website-mock.js'
import { parseJsonFromModel } from './ai-json.js'
import { isMinimaxEnabled, minimaxChat } from './minimax-client.js'

const INDUSTRY_HINT = DEFAULT_INDUSTRIES.join('、')

type BrandAssistJson = {
  industry: string
  city: string
  keywords: string
  competitors: string
  reasoning: string
}

export async function aiSuggestBrandFields(input: {
  name: string
  industry?: string
  city?: string
  businessDescription?: string
  competitors?: string
}) {
  if (!isMinimaxEnabled()) {
    return suggestBrandFields(input)
  }
  try {
    const content = await minimaxChat(
      [
        {
          role: 'system',
          content: `你是 GEO 投放助手里的品牌顾问。根据用户提供的品牌信息，输出用于 AI 搜索优化的字段。
行业请尽量从以下列表选一：${INDUSTRY_HINT}；城市为中国地级市。
只输出一个 JSON 对象，不要 markdown，字段：industry, city, keywords（逗号分隔中文关键词）, competitors（逗号分隔）, reasoning（一句话中文说明）。`,
        },
        {
          role: 'user',
          content: JSON.stringify({
            name: input.name,
            industry: input.industry ?? '',
            city: input.city ?? '',
            businessDescription: input.businessDescription ?? '',
            competitors: input.competitors ?? '',
          }),
        },
      ],
      { temperature: 0.4 },
    )
    const parsed = parseJsonFromModel<BrandAssistJson>(content)
    return {
      industry: parsed.industry?.trim() || input.industry || '本地生活服务',
      city: parsed.city?.trim() || input.city || '南京',
      keywords: parsed.keywords?.trim() || '',
      competitors: parsed.competitors?.trim() || input.competitors || '',
      reasoning: parsed.reasoning?.trim() || '已由 MiniMax 生成品牌字段建议。',
    }
  } catch (e) {
    console.warn('[ai] brand assist fallback to mock:', e instanceof Error ? e.message : e)
    return suggestBrandFields(input)
  }
}

type WebsiteFetchJson = {
  name: string
  industry: string
  city: string
  businessDescription: string
  competitors: string
  keywords: string
  reasoning: string
  sources: Array<{ label: string; snippet: string }>
}

export async function aiFetchBrandFromWebsite(websiteUrl: string): Promise<BrandWebsiteFetchResult> {
  const mockBase = mockFetchFromWebsite(websiteUrl)
  if (!isMinimaxEnabled()) {
    return mockBase
  }
  try {
    const content = await minimaxChat(
      [
        {
          role: 'system',
          content: `你是品牌官网分析助手。用户给出官网 URL（你无法真实访问网页），请结合域名、路径与常见行业知识，推断该品牌资料。
行业优先从：${INDUSTRY_HINT} 中选择。
只输出 JSON：name, industry, city, businessDescription, competitors, keywords（逗号分隔）, reasoning（说明推断依据）, sources（数组，2-4项，每项含 label 如「首页」「服务项目」与 snippet 摘要，80字内）。`,
        },
        {
          role: 'user',
          content: `官网 URL：${mockBase.website}\n域名提示：${new URL(mockBase.website).hostname}`,
        },
      ],
      { temperature: 0.5, maxTokens: 2500 },
    )
    const parsed = parseJsonFromModel<WebsiteFetchJson>(content)
    return {
      website: mockBase.website,
      name: parsed.name?.trim() || mockBase.name,
      industry: parsed.industry?.trim() || mockBase.industry,
      city: parsed.city?.trim() || mockBase.city,
      businessDescription: parsed.businessDescription?.trim() || mockBase.businessDescription,
      competitors: parsed.competitors?.trim() || mockBase.competitors,
      keywords: parsed.keywords?.trim() || mockBase.keywords,
      reasoning: `${parsed.reasoning?.trim() || ''}（MiniMax 推断，演示环境未真实爬取页面）`.trim(),
      sources:
        Array.isArray(parsed.sources) && parsed.sources.length > 0
          ? parsed.sources.map((s) => ({
              label: String(s.label || '页面'),
              snippet: String(s.snippet || '').slice(0, 200),
            }))
          : mockBase.sources,
    }
  } catch (e) {
    console.warn('[ai] website fetch fallback to mock:', e instanceof Error ? e.message : e)
    return mockBase
  }
}
