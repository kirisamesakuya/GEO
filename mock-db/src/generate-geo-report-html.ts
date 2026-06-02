type Branding = {
  name: string
  logoUrl?: string
  contactInfo?: string
  footerText?: string
  watermarkText?: string
}

type Analysis = {
  id: string
  brandName: string
  status: string
  createdAt: string
  completedAt?: string
  mentionRate?: number
  rankSummary?: string
  competitorSummary?: string
  citationSources?: string[]
  contentGaps?: string[]
  recommendations?: string[]
  platformResults?: Array<{ platform: string; mentioned: boolean; rank?: string }>
  targetPlatforms?: string[]
}

function esc(s: string) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function listItems(items: string[] | undefined) {
  if (!items?.length) return '<p class="muted">—</p>'
  return `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`
}

export function generateGeoReportHtml(analysis: Analysis, branding: Branding) {
  const date = new Date(analysis.completedAt ?? analysis.createdAt).toLocaleString('zh-CN')
  const watermark = branding.watermarkText ?? branding.name

  const platformBadges = (analysis.platformResults ?? [])
    .map(
      (p) =>
        `<span class="badge ${p.mentioned ? 'ok' : 'muted'}">${esc(p.platform)} ${p.mentioned ? esc(p.rank ?? '已提及') : '未提及'}</span>`,
    )
    .join('')

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <title>GEO 分析报告 - ${esc(analysis.brandName)}</title>
  <style>
    @page { size: A4; margin: 18mm 16mm; }
    * { box-sizing: border-box; }
    body {
      font-family: "PingFang SC", "Microsoft YaHei", sans-serif;
      color: #1a1a1a;
      line-height: 1.6;
      margin: 0;
      position: relative;
    }
    .watermark {
      position: fixed;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 72px;
      font-weight: 700;
      color: rgba(0,0,0,0.04);
      transform: rotate(-24deg);
      pointer-events: none;
      z-index: 0;
      user-select: none;
    }
    .page { position: relative; z-index: 1; max-width: 800px; margin: 0 auto; padding: 24px; }
    header {
      border-bottom: 2px solid #2563eb;
      padding-bottom: 16px;
      margin-bottom: 24px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
    }
    .brand-mark h1 { margin: 0; font-size: 22px; color: #2563eb; }
    .brand-mark p { margin: 4px 0 0; font-size: 12px; color: #666; }
    .report-title h2 { margin: 0; font-size: 26px; }
    .report-title p { margin: 6px 0 0; font-size: 13px; color: #666; }
    section { margin-bottom: 20px; page-break-inside: avoid; }
    section h3 {
      font-size: 15px;
      margin: 0 0 8px;
      padding-left: 8px;
      border-left: 3px solid #2563eb;
    }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .card {
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      padding: 14px 16px;
      background: #fafafa;
    }
    .metric { font-size: 32px; font-weight: 700; color: #2563eb; margin: 0; }
    .badge {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 12px;
      margin: 2px 4px 2px 0;
      border: 1px solid #e5e7eb;
    }
    .badge.ok { background: #ecfdf5; border-color: #a7f3d0; color: #065f46; }
    .badge.muted { background: #f3f4f6; color: #6b7280; }
    ul { margin: 0; padding-left: 1.2em; }
    li { margin: 4px 0; font-size: 13px; }
    .muted { color: #6b7280; font-size: 13px; }
    footer {
      margin-top: 32px;
      padding-top: 16px;
      border-top: 1px solid #e5e7eb;
      font-size: 11px;
      color: #6b7280;
      text-align: center;
    }
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="watermark">${esc(watermark)}</div>
  <div class="page">
    <header>
      <div class="brand-mark">
        <h1>${esc(branding.name)}</h1>
        ${branding.contactInfo ? `<p>${esc(branding.contactInfo)}</p>` : ''}
      </div>
      <div class="report-title">
        <h2>GEO 分析报告</h2>
        <p>${esc(analysis.brandName)} · ${esc(date)}</p>
        <p class="muted">报告编号 ${esc(analysis.id)}</p>
      </div>
    </header>

    <section class="grid">
      <div class="card">
        <h3>品牌提及率</h3>
        <p class="metric">${analysis.mentionRate ?? '—'}${analysis.mentionRate != null ? '%' : ''}</p>
      </div>
      <div class="card">
        <h3>排名摘要</h3>
        <p class="muted">${esc(analysis.rankSummary ?? '—')}</p>
      </div>
    </section>

    <section>
      <h3>各 AI 平台表现</h3>
      <div>${platformBadges || '<p class="muted">—</p>'}</div>
    </section>

    <section>
      <h3>竞品对比</h3>
      <p class="muted">${esc(analysis.competitorSummary ?? '—')}</p>
    </section>

    <section>
      <h3>引用来源</h3>
      ${listItems(analysis.citationSources)}
    </section>

    <section>
      <h3>内容缺口</h3>
      ${listItems(analysis.contentGaps)}
    </section>

    <section>
      <h3>优化建议</h3>
      ${listItems(analysis.recommendations)}
    </section>

    <footer>
      ${branding.footerText ? esc(branding.footerText) : esc(branding.name)}
      · 生成时间 ${esc(new Date().toLocaleString('zh-CN'))}
    </footer>

    <p class="no-print muted" style="margin-top:24px;text-align:center">
      请使用浏览器「打印」→「另存为 PDF」保存本报告
    </p>
  </div>
  <script class="no-print">
    if (location.search.includes('autoprint=1')) {
      window.addEventListener('load', () => setTimeout(() => window.print(), 400));
    }
  </script>
</body>
</html>`
}
