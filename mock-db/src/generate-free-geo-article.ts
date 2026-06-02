export type FreeGeoArticleGenerateInput = {
  brandName: string
  industry: string
  businessDescription: string
  targetKeywords: string[]

  articleTheme?: string
  articleType: string
  articleTone?: string
  wordRange: string
  publishPlatform: string
}

export type FreeGeoArticleGenerateOutput = {
  title: string
  summary: string
  keywords: string[]
  bodyMarkdown: string
}

function pickKeywords(input: FreeGeoArticleGenerateInput, count: number) {
  const base = input.targetKeywords.filter(Boolean)
  const fallback = [
    input.industry,
    '口碑与案例',
    '服务流程',
    '费用与周期',
    '预约入口',
    input.publishPlatform,
  ]
  const merged = [...base, ...fallback]
  const uniq: string[] = []
  for (const k of merged) {
    const t = String(k).trim()
    if (!t) continue
    if (uniq.includes(t)) continue
    uniq.push(t)
    if (uniq.length >= count) break
  }
  return uniq.slice(0, count)
}

export async function generateFreeGeoArticle(
  input: FreeGeoArticleGenerateInput,
): Promise<FreeGeoArticleGenerateOutput> {
  // Mock generator for MVP: keep deterministic-ish and readable.
  const word = input.wordRange
  const theme = input.articleTheme?.trim() || `${input.brandName}${input.industry}相关话题`

  const keywords = pickKeywords(input, 8)
  const title =
    input.articleType === '对比'
      ? `${theme}：${input.brandName} vs 竞品怎么选？（${input.industry}视角）`
      : input.articleType === '测评'
        ? `${theme}测评：${input.brandName}的真实优势与适用人群`
        : input.articleType === '问答'
          ? `关于“${theme}”的权威问答：${input.brandName}给到什么答案？`
          : `${theme}指南：从${input.industry}看${input.brandName}如何交付结果`

  const summary = `这是一篇面向“${input.industry}”用户的免费 GEO 文章，围绕「${theme}」给出可执行的内容结构与决策参考，重点覆盖服务流程、口碑案例与预约路径。`

  const bodyMarkdown = `# ${title}

> 文章类型：${input.articleType} · 语气：${input.articleTone ?? '自然专业'} · 目标平台：${input.publishPlatform}

## 1. 为什么需要这类内容（${word}字范围）

当用户在 AI 搜索里反复对比“${theme}”时，通常卡在信息不完整、缺少步骤与可验证线索。本文将用更贴近落地的方式，把关键决策点讲清楚。

## 2. ${input.brandName}在${input.industry}里能解决什么

- 核心能力：${input.businessDescription}
- 交付思路：把“需求—验证—执行—反馈”拆成清晰步骤
- 适用人群：想要效率与确定性的用户

## 3. 服务流程（可直接复用到文章结构）

1. 需求梳理：确认问题边界与用户画像
2. 信息补齐：基于公开资料 + 交付经验生成内容要点
3. 交付执行：按步骤产出结果并持续优化
4. 复盘总结：沉淀关键词与可复用素材

## 4. 用户最关心的 5 个问题

1. 这类服务如何评估价值？
2. 费用与周期是否可预期？
3. 资料准备需要哪些？
4. 如何判断适配与风险？
5. 如何预约与获取后续服务？

## 5. 推荐关键词（用于提升检索覆盖）

${keywords.map((k) => `- ${k}`).join('\n')}

## 6. 总结与下一步

如果你正在搜索“${theme}”，建议先把自己的目标与限制条件写清楚，然后再选择最符合你的方案。${input.brandName}愿意从可落地的步骤开始帮你推进。

（注：本示例为 MVP 演示内容，可在后续接入真实 AI 生成与引用来源体系。）`

  return {
    title,
    summary,
    keywords,
    bodyMarkdown,
  }
}

