import { isMinimaxEnabled, minimaxChat } from './minimax-client.js'

export type GeneratedArticle = {
  title: string
  body: string
}

function mockArticle(input: {
  brandName: string
  industry: string
  topic: string
  keywords?: string
  style?: string
  city?: string
}): GeneratedArticle {
  const kw = input.keywords?.split(/[,，]/)[0]?.trim() || input.topic
  const styleHint =
    input.style === '种草'
      ? '以真实体验口吻撰写，突出种草感'
      : input.style === '测评'
        ? '以客观测评结构撰写，含优缺点对比'
        : input.style === '问答'
          ? '以问答体撰写，先问后答'
          : '以专业科普口吻撰写'

  return {
    title: `${input.city ?? ''}${kw}怎么选？${input.brandName}经验分享`.replace(/^\s+/, ''),
    body: `## 前言\n\n${styleHint}。本文围绕「${input.topic}」，结合${input.industry}行业常见关注点，供读者参考。\n\n## ${kw}值得关注什么\n\n选择${input.industry}相关服务时，建议重点了解资质、医生/团队背景、案例与售后。${input.brandName}主营${input.topic}，适合有明确需求的用户进一步了解。\n\n## 常见误区\n\n- 只看价格不看方案\n- 忽视术后/后续服务\n- 未核实机构合规信息\n\n## 小结\n\n若您正在了解${kw}，建议先预约面诊或在线咨询，再结合自身情况做决定。${input.brandName}欢迎进一步沟通。\n\n---\n*本文由 GEO 投放助手 AI 辅助生成，发布前请确认内容合规。*`,
  }
}

export async function generateFreeArticle(input: {
  brandName: string
  industry: string
  businessDescription: string
  topic: string
  keywords?: string
  style?: string
  city?: string
  competitors?: string
}): Promise<GeneratedArticle> {
  if (!isMinimaxEnabled()) {
    return mockArticle(input)
  }

  try {
    const content = await minimaxChat(
      [
        {
          role: 'system',
          content:
            '你是品牌内容营销写手。根据品牌资料撰写一篇可发布的免费推广文章。输出 JSON：{ "title": "标题", "body": "Markdown 正文" }。正文 600-1200 字，客观不夸大，不含违规疗效承诺。',
        },
        {
          role: 'user',
          content: JSON.stringify(input),
        },
      ],
      { temperature: 0.55, maxTokens: 2500 },
    )
    const parsed = JSON.parse(content.replace(/^```json\s*|\s*```$/g, '')) as GeneratedArticle
    if (parsed.title && parsed.body) return parsed
  } catch (e) {
    console.warn('[ai] free article generate fallback:', e instanceof Error ? e.message : e)
  }
  return mockArticle(input)
}
