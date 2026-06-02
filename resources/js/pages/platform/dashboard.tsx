import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Clock3,
  FileText,
  Gauge,
  Layers3,
  RadioTower,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { platformMetricsApi, type PlatformMetrics, type PlatformMetricsPeriod } from '@/api/platform-metrics-api'
import { useMockDb } from '@/contexts/mock-db-context'
import { cn } from '@/lib/utils'

const PERIODS: Array<{ value: PlatformMetricsPeriod; label: string }> = [
  { value: 'today', label: '今天' },
  { value: '7d', label: '近 7 天' },
  { value: 'all', label: '累计' },
]

const panelClassName = 'rounded-lg border border-slate-200 bg-white shadow-sm'

function formatPercent(value: number, total: number) {
  if (total <= 0) return '0%'
  return `${Math.round((value / total) * 100)}%`
}

function ProgressLine({
  label,
  value,
  max,
  to,
  barClassName,
  valueClassName,
}: {
  label: string
  value: number
  max: number
  to?: string
  barClassName: string
  valueClassName?: string
}) {
  const pct = max > 0 && value > 0 ? Math.max(4, Math.round((value / max) * 100)) : 0
  const content = (
    <div className="group/line space-y-2">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className={cn('text-sm font-semibold text-slate-900', valueClassName)}>{value}</p>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div className={cn('h-full rounded-full transition-all', barClassName)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )

  return to ? (
    <Link to={to} className="block rounded-md transition-opacity hover:opacity-80">
      {content}
    </Link>
  ) : (
    content
  )
}

function KpiTile({
  label,
  value,
  caption,
  to,
  icon: Icon,
  tone,
}: {
  label: string
  value: number
  caption: string
  to?: string
  icon: typeof Gauge
  tone: 'blue' | 'emerald' | 'amber' | 'sky'
}) {
  const tones = {
    blue: 'bg-blue-50 text-blue-700 ring-blue-100',
    emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
    amber: 'bg-amber-50 text-amber-700 ring-amber-100',
    sky: 'bg-sky-50 text-sky-700 ring-sky-100',
  }

  const content = (
    <div className={cn(panelClassName, 'group h-full p-4 transition hover:border-slate-300 hover:shadow-md')}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-3 text-3xl font-bold leading-none text-slate-950">{value}</p>
        </div>
        <span className={cn('rounded-md p-2 ring-1', tones[tone])}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
        <p className="truncate text-xs text-slate-500">{caption}</p>
        {to && <ArrowUpRight className="h-4 w-4 text-slate-400 transition group-hover:text-slate-700" />}
      </div>
    </div>
  )

  return to ? (
    <Link to={to} className="block">
      {content}
    </Link>
  ) : (
    content
  )
}

function SegmentedBar({
  value,
  segments,
  compact = false,
}: {
  value: string
  segments: Array<{ label: string; count: number; className: string }>
  compact?: boolean
}) {
  const total = segments.reduce((sum, s) => sum + s.count, 0)
  return (
    <div className="space-y-4">
      <div className="flex items-baseline gap-3">
        <p className={cn('font-bold leading-none text-slate-950', compact ? 'text-2xl' : 'text-4xl')}>{value}</p>
        <p className="text-xs font-medium text-slate-500">合计</p>
      </div>
      <div className="flex h-3 overflow-hidden rounded-full bg-slate-100">
        {segments.map((s) => {
          const w = total > 0 ? (s.count / total) * 100 : 0
          return (
            <div
              key={s.label}
              className={cn('h-full', s.className)}
              style={{ width: `${w}%` }}
              aria-label={`${s.label}:${s.count}`}
            />
          )
        })}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {segments.map((s) => (
          <div key={s.label} className="flex items-center justify-between text-sm">
            <span className="flex min-w-0 items-center gap-2 text-slate-600">
              <span className={cn('h-2.5 w-2.5 rounded-full', s.className)} />
              {s.label}
            </span>
            <span className="font-semibold text-slate-950">{s.count}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function WorkQueueItem({
  title,
  value,
  meta,
  to,
  tone,
}: {
  title: string
  value: number
  meta: string
  to: string
  tone: 'amber' | 'rose' | 'blue' | 'slate'
}) {
  const tones = {
    amber: 'border-amber-200 bg-amber-50 text-amber-800',
    rose: 'border-rose-200 bg-rose-50 text-rose-800',
    blue: 'border-blue-200 bg-blue-50 text-blue-800',
    slate: 'border-slate-200 bg-slate-50 text-slate-800',
  }

  return (
    <Link
      to={to}
      className="group flex items-center justify-between gap-4 border-t border-slate-100 py-4 first:border-t-0 first:pt-0 last:pb-0"
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className={cn('rounded-md border px-2 py-0.5 text-xs font-semibold', tones[tone])}>{value}</span>
          <p className="truncate text-sm font-semibold text-slate-950">{title}</p>
        </div>
        <p className="mt-1 text-xs text-slate-500">{meta}</p>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-slate-700" />
    </Link>
  )
}

function FlowStep({
  label,
  value,
  percent,
  tone,
}: {
  label: string
  value: number
  percent: string
  tone: 'blue' | 'emerald' | 'amber' | 'rose' | 'slate'
}) {
  const tones = {
    blue: 'bg-blue-600',
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-500',
    rose: 'bg-rose-500',
    slate: 'bg-slate-400',
  }

  return (
    <div className="min-w-0 rounded-lg border border-slate-200 bg-slate-50/80 p-3">
      <div className="flex items-center justify-between gap-3">
        <p className="truncate text-xs font-medium text-slate-500">{label}</p>
        <p className="text-xs font-semibold text-slate-500">{percent}</p>
      </div>
      <p className="mt-2 text-xl font-bold leading-none text-slate-950">{value}</p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white">
        <div className={cn('h-full rounded-full', tones[tone])} style={{ width: percent }} />
      </div>
    </div>
  )
}

export default function PlatformDashboardPage() {
  const { dashboard: legacy, loading: legacyLoading } = useMockDb()
  const [period, setPeriod] = useState<PlatformMetricsPeriod>('7d')
  const [metrics, setMetrics] = useState<PlatformMetrics | null>(null)
  const [metricsLoading, setMetricsLoading] = useState(true)

  useEffect(() => {
    setMetricsLoading(true)
    void platformMetricsApi
      .get(period)
      .then(setMetrics)
      .catch(() => setMetrics(null))
      .finally(() => setMetricsLoading(false))
  }, [period])

  const loading = legacyLoading || metricsLoading
  if (loading) return <p className="text-muted-foreground">加载看板…</p>

  const m = metrics
  const publishers = m?.publishers ?? 0
  const brands = m?.brands ?? 0
  const freeArticles = m?.freeArticles ?? 0
  const geoAnalyses = m?.geoAnalyses ?? 0
  const reportDownloads = m?.reportDownloads ?? 0
  const websiteOrders = m?.websiteOrders ?? 0
  const websitePendingInternal = m?.websitePendingInternal ?? 0
  const websitePendingAccept = m?.websitePendingAccept ?? 0
  const websiteDeployed = m?.websiteDeployed ?? 0
  const hermesPending = m?.hermesPending ?? 0
  const hermesSuccess = m?.hermesSuccess ?? 0
  const hermesFailed = m?.hermesFailed ?? 0
  const hermesTotal = hermesPending + hermesSuccess + hermesFailed
  const activeOrders = legacy.inProgressTotal
  const actionTotal = hermesFailed + websitePendingInternal + legacy.pendingOnboarding + legacy.dispute
  const scaleMax = Math.max(
    publishers,
    brands,
    freeArticles,
    geoAnalyses,
    reportDownloads,
    websiteOrders,
    websitePendingInternal,
    websitePendingAccept,
    websiteDeployed,
    1,
  )

  const alerts = [
    hermesFailed > 0 && {
      label: `Hermes 发布失败 ${hermesFailed} 条`,
      to: '/platform/hermes',
    },
    websitePendingInternal > 0 && {
      label: `技术订单待内部处理 ${websitePendingInternal} 单`,
      to: '/platform/website-orders',
    },
  ].filter(Boolean) as Array<{ label: string; to: string }>

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-slate-800 bg-slate-950 p-5 text-white shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-blue-200">
              <Gauge className="h-4 w-4" />
              平台实时指挥区
            </div>
            <h1 className="mt-3 text-2xl font-bold leading-tight">平台运营驾驶舱</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              近 7 天运营节奏：规模增长、发布链路、网站订单和撮合履约。
            </p>
          </div>
          <div className="flex rounded-lg border border-white/10 bg-white/5 p-0.5">
            {PERIODS.map((p) => (
              <button
                key={p.value}
                type="button"
                className={cn(
                  'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                  period === p.value
                    ? 'bg-white text-slate-950'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white',
                )}
                onClick={() => setPeriod(p.value)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-3 md:grid-cols-4">
          <div className="rounded-lg border border-white/10 bg-white/[0.06] p-4">
            <p className="text-xs font-medium text-slate-300">当前待处理</p>
            <p className="mt-2 text-3xl font-bold leading-none">{actionTotal}</p>
            <p className="mt-2 text-xs text-slate-400">失败、审核、争议与技术待办</p>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/[0.06] p-4">
            <p className="text-xs font-medium text-slate-300">Hermes 成功率</p>
            <p className="mt-2 text-3xl font-bold leading-none">{formatPercent(hermesSuccess, hermesTotal)}</p>
            <p className="mt-2 text-xs text-slate-400">成功 {hermesSuccess} / 总计 {hermesTotal}</p>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/[0.06] p-4">
            <p className="text-xs font-medium text-slate-300">网站订单履约</p>
            <p className="mt-2 text-3xl font-bold leading-none">{websiteOrders}</p>
            <p className="mt-2 text-xs text-slate-400">已部署 {websiteDeployed}，验收中 {websitePendingAccept}</p>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/[0.06] p-4">
            <p className="text-xs font-medium text-slate-300">撮合订单运转</p>
            <p className="mt-2 text-3xl font-bold leading-none">{activeOrders}</p>
            <p className="mt-2 text-xs text-slate-400">含接单、交付、验收、返修、争议</p>
          </div>
        </div>
      </section>

      {alerts.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2">
          {alerts.map((a) => (
            <Link
              key={a.to}
              to={a.to}
              className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 transition hover:border-amber-300 hover:bg-amber-100/70"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {a.label}
              <span className="ml-auto text-xs">去处理</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          ))}
        </div>
      )}

      <section className="grid gap-4 lg:grid-cols-4">
        <KpiTile
          label="注册客户"
          value={publishers}
          caption="商家侧规模"
          to="/platform/publishers"
          icon={Users}
          tone="blue"
        />
        <KpiTile label="品牌数量" value={brands} caption="品牌资产沉淀" to="/platform/work-items" icon={Layers3} tone="sky" />
        <KpiTile
          label="免费文章任务"
          value={freeArticles}
          caption="内容漏斗入口"
          to="/platform/hermes"
          icon={FileText}
          tone="emerald"
        />
        <KpiTile
          label="GEO 分析"
          value={geoAnalyses}
          caption="分析报告产能"
          to="/platform/geo-analyses"
          icon={BarChart3}
          tone="amber"
        />
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.05fr_1.45fr]">
        <div className={cn(panelClassName, 'p-5')}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">Command Queue</p>
              <h2 className="mt-1 text-lg font-semibold text-slate-950">今日运营队列</h2>
            </div>
            <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
              {actionTotal} 待处理
            </span>
          </div>
          <div className="mt-5">
            <WorkQueueItem
              title="Hermes 发布失败"
              value={hermesFailed}
              meta="优先排查发布链路与失败原因"
              to="/platform/hermes"
              tone={hermesFailed > 0 ? 'rose' : 'slate'}
            />
            <WorkQueueItem
              title="技术订单待内部处理"
              value={websitePendingInternal}
              meta="分配实施、确认素材与排期"
              to="/platform/website-orders"
              tone={websitePendingInternal > 0 ? 'amber' : 'slate'}
            />
            <WorkQueueItem
              title="入驻审核"
              value={legacy.pendingOnboarding}
              meta="服务商资质与资源信息审核"
              to="/platform/onboarding"
              tone={legacy.pendingOnboarding > 0 ? 'blue' : 'slate'}
            />
            <WorkQueueItem
              title="争议处理"
              value={legacy.dispute}
              meta="订单履约异常与售后仲裁"
              to="/platform/disputes"
              tone={legacy.dispute > 0 ? 'rose' : 'slate'}
            />
          </div>
        </div>

        <div className={cn(panelClassName, 'p-5')}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">Delivery Flow</p>
              <h2 className="mt-1 text-lg font-semibold text-slate-950">履约流程健康</h2>
            </div>
            <Button size="sm" variant="outline" asChild>
              <Link to="/platform/website-orders">查看订单</Link>
            </Button>
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <RadioTower className="h-4 w-4 text-blue-700" />
                <h3 className="text-sm font-semibold text-slate-900">Hermes 发布链路</h3>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <FlowStep label="待发布" value={hermesPending} percent={formatPercent(hermesPending, hermesTotal)} tone="amber" />
                <FlowStep label="成功" value={hermesSuccess} percent={formatPercent(hermesSuccess, hermesTotal)} tone="emerald" />
                <FlowStep label="失败" value={hermesFailed} percent={formatPercent(hermesFailed, hermesTotal)} tone="rose" />
              </div>
              <SegmentedBar
                compact
                value={`${hermesTotal}`}
                segments={[
                  { label: '待发布', count: hermesPending, className: 'bg-amber-500' },
                  { label: '成功', count: hermesSuccess, className: 'bg-emerald-500' },
                  { label: '失败', count: hermesFailed, className: 'bg-rose-500' },
                ]}
              />
            </div>

            <div className="space-y-4 border-t border-slate-100 pt-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                <h3 className="text-sm font-semibold text-slate-900">网站技术订单</h3>
              </div>
              <div className="grid gap-3">
                <ProgressLine
                  label="报告下载"
                  value={reportDownloads}
                  max={scaleMax}
                  to="/platform/geo-report-branding"
                  barClassName="bg-blue-600"
                />
                <ProgressLine
                  label="网站技术订单"
                  value={websiteOrders}
                  max={scaleMax}
                  to="/platform/website-orders"
                  barClassName="bg-sky-500"
                />
                <ProgressLine
                  label="待内部处理"
                  value={websitePendingInternal}
                  max={scaleMax}
                  to="/platform/website-orders"
                  barClassName="bg-amber-500"
                  valueClassName={websitePendingInternal > 0 ? 'text-amber-700' : undefined}
                />
                <ProgressLine
                  label="待客户验收"
                  value={websitePendingAccept}
                  max={scaleMax}
                  to="/platform/website-orders"
                  barClassName="bg-emerald-500"
                />
                <ProgressLine
                  label="已部署"
                  value={websiteDeployed}
                  max={scaleMax}
                  to="/platform/website-orders"
                  barClassName="bg-slate-600"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.45fr_1.05fr]">
        <div className={cn(panelClassName, 'p-5')}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">Marketplace Orders</p>
              <h2 className="mt-1 text-lg font-semibold text-slate-950">撮合订单（v1.1）</h2>
            </div>
            <Button size="sm" variant="outline" asChild>
              <Link to="/platform/orders">订单监控</Link>
            </Button>
          </div>
          <div className="mt-5">
            <SegmentedBar
              value={`${legacy.inProgressTotal}`}
              segments={[
                { label: '待接单', count: legacy.open, className: 'bg-blue-600' },
                { label: '交付中', count: legacy.delivering, className: 'bg-sky-500' },
                { label: '待验收', count: legacy.submitted, className: 'bg-emerald-500' },
                { label: '返修中', count: legacy.revision, className: 'bg-amber-500' },
                { label: '争议中', count: legacy.dispute, className: 'bg-rose-500' },
              ]}
            />
          </div>
        </div>

        <div className={cn(panelClassName, 'p-5')}>
          <div className="flex items-center gap-2">
            <Clock3 className="h-4 w-4 text-slate-500" />
            <h2 className="text-lg font-semibold text-slate-950">快捷入口</h2>
          </div>
          <div className="mt-5 grid gap-3">
            <Button className="justify-between" asChild>
              <Link to="/platform/work-items">
                任务与报告
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button variant="outline" className="justify-between" asChild>
              <Link to="/platform/onboarding">
                入驻审核
                <span className="ml-auto rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
                  {legacy.pendingOnboarding}
                </span>
              </Link>
            </Button>
            <Button variant="outline" className="justify-between" asChild>
              <Link to="/platform/disputes">
                争议处理
                <span className="ml-auto rounded-md bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700">
                  {legacy.dispute}
                </span>
              </Link>
            </Button>
            <Button variant="outline" className="justify-between" asChild>
              <Link to="/platform/hermes">
                Hermes 监控
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
