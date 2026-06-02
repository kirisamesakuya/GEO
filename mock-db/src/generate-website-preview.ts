import { isMinimaxEnabled, minimaxChat } from './minimax-client.js'

export type WebsitePreviewInput = {
  brandName: string
  industry: string
  businessDescription: string
  pageType: string
  pageGoal: string
  copyText?: string
  contactInfo?: string
  referenceUrl?: string
  city?: string
}

function mockLandingPage(input: WebsitePreviewInput): string {
  const headline =
    input.pageType === 'product'
      ? `${input.brandName} · 产品亮点`
      : input.pageType === 'campaign'
        ? `${input.brandName} · 限时活动`
        : `${input.brandName} · ${input.industry}专业服务`

  const body = input.copyText?.trim() || input.businessDescription

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${headline}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: "PingFang SC", "Microsoft YaHei", sans-serif; color: #0f172a; background: #f8fafc; }
    .hero {
      background: linear-gradient(135deg, #1d4ed8 0%, #3b82f6 50%, #60a5fa 100%);
      color: #fff; padding: 64px 24px 80px; text-align: center;
    }
    .hero h1 { font-size: clamp(1.75rem, 5vw, 2.75rem); font-weight: 800; letter-spacing: -0.02em; }
    .hero p { margin-top: 16px; font-size: 1.05rem; opacity: 0.92; max-width: 560px; margin-inline: auto; line-height: 1.7; }
    .cta { display: inline-block; margin-top: 28px; padding: 14px 32px; background: #fff; color: #1d4ed8; font-weight: 700; border-radius: 999px; text-decoration: none; }
    .section { max-width: 960px; margin: 0 auto; padding: 48px 24px; }
    .section h2 { font-size: 1.35rem; margin-bottom: 20px; color: #1e40af; }
    .grid { display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); }
    .card { background: #fff; border-radius: 12px; padding: 24px; border: 1px solid #e2e8f0; box-shadow: 0 1px 3px rgba(0,0,0,.06); }
    .card h3 { font-size: 1rem; margin-bottom: 8px; }
    .card p { font-size: 0.9rem; color: #64748b; line-height: 1.6; }
    footer { text-align: center; padding: 32px; font-size: 0.85rem; color: #94a3b8; border-top: 1px solid #e2e8f0; }
    .badge { display: inline-block; margin-top: 12px; padding: 4px 12px; background: rgba(255,255,255,.2); border-radius: 999px; font-size: 0.8rem; }
  </style>
</head>
<body>
  <header class="hero">
    <span class="badge">AI 生成预览 · ${input.pageGoal}</span>
    <h1>${headline}</h1>
    <p>${body.slice(0, 200)}</p>
    <a class="cta" href="#contact">立即咨询</a>
  </header>
  <section class="section">
    <h2>为什么选择 ${input.brandName}</h2>
    <div class="grid">
      <div class="card"><h3>专业团队</h3><p>深耕${input.industry}，提供可信赖的解决方案。</p></div>
      <div class="card"><h3>透明服务</h3><p>流程清晰、响应及时，满足${input.pageGoal}目标。</p></div>
      <div class="card"><h3>本地优势</h3><p>${input.city ? `${input.city}本地` : '全国'}服务网络，快速触达客户。</p></div>
    </div>
  </section>
  <section class="section" id="contact">
    <h2>联系我们</h2>
    <p style="color:#64748b;line-height:1.7">${input.contactInfo || '留下联系方式，我们将尽快与您联系。'}</p>
  </section>
  <footer>本页面为 AI 生成预览，正式部署前需内部团队确认 · GEO 投放助手</footer>
</body>
</html>`
}

export async function generateWebsitePreview(input: WebsitePreviewInput): Promise<string> {
  if (!isMinimaxEnabled()) {
    return mockLandingPage(input)
  }
  try {
    const content = await minimaxChat(
      [
        {
          role: 'system',
          content:
            '你是网页设计师。根据品牌与材料生成单页落地页 HTML（含内联 CSS，不要外部依赖）。只输出完整 HTML 文档，现代简洁风格，中文内容。',
        },
        { role: 'user', content: JSON.stringify(input) },
      ],
      { temperature: 0.5, maxTokens: 4000 },
    )
    if (content.includes('<html') || content.includes('<!DOCTYPE')) {
      return content.replace(/^```html\s*|\s*```$/g, '')
    }
  } catch (e) {
    console.warn('[ai] website preview fallback:', e instanceof Error ? e.message : e)
  }
  return mockLandingPage(input)
}
