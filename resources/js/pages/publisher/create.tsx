import { Link } from 'react-router-dom'
import { FileText, Globe, LayoutTemplate, Megaphone, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useMvpData } from '@/contexts/mvp-data-context'

const entries = [
  {
    icon: FileText,
    title: '免费文章任务',
    desc: 'AI 生成文章，确认后由 Hermes 定时发布到您的平台账号',
    to: '/publisher/free-articles/create',
    cta: '创建文章任务',
    available: true,
    withBrandId: true,
  },
  {
    icon: Sparkles,
    title: '免费 GEO 文章',
    desc: '独立入口：先生成并编辑文章，再决定是否发布或转正式任务',
    to: '/publisher/free-geo-articles/create',
    cta: '新建 GEO 文章',
    available: true,
    withBrandId: false,
  },
  {
    icon: Megaphone,
    title: '付费广告投放任务',
    desc: '发布到任务大厅，由接单方报价或按一口价承接（付费文章、软广、硬广、视频等）',
    to: '/publisher/tasks/create?category=paid',
    cta: '创建投放任务',
    available: true,
    withBrandId: true,
  },
  {
    icon: Globe,
    title: 'GEO 分析报告',
    desc: '独立分析品牌在 AI 搜索与推荐中的表现，生成可下载报告',
    to: '/publisher/geo-analysis',
    cta: '发起 GEO 分析',
    available: true,
    withBrandId: false,
  },
  {
    icon: LayoutTemplate,
    title: 'AI 网页 / 网站部署',
    desc: '上传材料生成网页预览，提交部署需求后由内部团队交付',
    to: '/publisher/website-orders/create',
    cta: '创建网站订单',
    available: true,
    withBrandId: true,
  },
] as const

export default function PublisherCreatePage() {
  const { activeBrands } = useMvpData()
  const defaultBrandId = activeBrands[0]?.id

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">创建任务 / 订单</h1>
        <p className="mt-1 text-muted-foreground">
          选择业务类型，品牌资料将自动带入为默认值
        </p>
      </div>

      <Card className="border-primary/30 bg-primary/5">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">不知道从哪开始？按目标选择</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 text-sm sm:grid-cols-2">
          <p>我要免费获客内容 → 免费文章任务 / 免费 GEO 文章</p>
          <p>我要找达人投放 → 付费广告投放任务</p>
          <p>我要看品牌 GEO 表现 → GEO 分析报告</p>
          <p>我要做落地页 / 官网页 → AI 网页 / 网站部署</p>
        </CardContent>
      </Card>

      {activeBrands.length === 0 && (
        <Card className="border-amber-200 bg-amber-50/50">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-6">
            <p className="text-sm text-amber-900">请先创建品牌资料，再发起任务或分析</p>
            <Button size="sm" asChild>
              <Link to="/publisher/brands/create">新增品牌</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4">
        {entries.map((entry) => {
          const Icon = entry.icon
          const href =
            defaultBrandId && entry.withBrandId
              ? `${entry.to}${entry.to.includes('?') ? '&' : '?'}brandId=${defaultBrandId}`
              : entry.to

          return (
            <Card key={entry.title} className={entry.available ? '' : 'opacity-75'}>
              <CardHeader className="flex flex-row items-start gap-4 space-y-0 pb-2">
                <div className="rounded-lg bg-primary/10 p-2.5 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <CardTitle className="text-lg">{entry.title}</CardTitle>
                  <p className="mt-1 text-sm text-muted-foreground">{entry.desc}</p>
                </div>
              </CardHeader>
              <CardContent>
                {entry.available ? (
                  <Button asChild>
                    <Link to={href}>{entry.cta}</Link>
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
