import { useMemo, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { StatusBadge } from '@/components/geo/status-badge'
import { ProviderMarketplaceActionButtons } from '@/components/geo/task-action-buttons'
import { formatCurrency, formatDate } from '@/lib/utils'
import { MVP_TASK_TYPES } from '@/lib/task-types'
import { Link } from 'react-router-dom'
import { useAuth } from '@/contexts/auth-context'
import { useMockDb } from '@/contexts/mock-db-context'
import { demoApi } from '@/api/demo-actions'
import { trackEvent } from '@/lib/analytics'
import type { Task } from '@/types'

export default function ProviderMarketplacePage() {
  const { user } = useAuth()
  const { marketTasks, loading, refetch } = useMockDb()
  const approved = user.providerApproved === true
  const [typeFilter, setTypeFilter] = useState('all')
  const [minBudget, setMinBudget] = useState('')
  const [maxBudget, setMaxBudget] = useState('')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Task | undefined>()
  const [quoteAmount, setQuoteAmount] = useState('300')
  const [quoteDays, setQuoteDays] = useState('3')
  const [busy, setBusy] = useState(false)

  const tasks = useMemo(() => {
    return marketTasks.filter((task) => {
      if (typeFilter !== 'all' && task.type !== typeFilter) return false
      if (minBudget && task.budget < Number(minBudget)) return false
      if (maxBudget && task.budget > Number(maxBudget)) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        if (
          !task.title.toLowerCase().includes(q) &&
          !task.projectName?.toLowerCase().includes(q) &&
          !task.brandName.toLowerCase().includes(q) &&
          !task.typeLabel.includes(search)
        ) {
          return false
        }
      }
      return true
    })
  }, [marketTasks, typeFilter, minBudget, maxBudget, search])

  if (loading) return <p className="text-muted-foreground">加载任务大厅…</p>

  if (!approved) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm">
          <p className="font-medium">入驻审核通过后方可接单</p>
          <Button className="mt-4" asChild>
            <Link to="/provider/onboarding">去提交入驻</Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  const handleAction = async (action: string, task: Task) => {
    setBusy(true)
    try {
      if (action === '立即接单') {
        trackEvent('task_accept_click', { task_id: task.id })
        await demoApi.acceptTask(task.id)
        alert('接单成功，请到「我的订单」开始制作并提交交付物')
      } else if (action === '提交报价') {
        trackEvent('quote_submit', { task_id: task.id })
        await demoApi.submitQuote(task.id, {
          amount: Number(quoteAmount) || 0,
          deliveryDays: Number(quoteDays) || 3,
          message: '含一轮返修',
        })
        alert('报价已提交，等待商家选择')
      }
      await refetch()
    } catch (e) {
      alert(e instanceof Error ? e.message : '操作失败')
    } finally {
      setBusy(false)
    }
  }

  const active = selected ?? tasks[0]

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">任务大厅</h1>
      <p className="text-sm text-muted-foreground">
        v1.2 仅展示内容类撮合任务；免费文章与技术订单不在接单广场出现
      </p>
      <div className="flex flex-wrap gap-4">
        <div className="space-y-1">
          <Label className="text-xs">任务类型</Label>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部类型</SelectItem>
              {MVP_TASK_TYPES.map((t) => (
                <SelectItem key={t.value} value={t.value}>
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">最低预算</Label>
          <Input
            className="w-28"
            type="number"
            value={minBudget}
            onChange={(e) => setMinBudget(e.target.value)}
            placeholder="0"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">最高预算</Label>
          <Input
            className="w-28"
            type="number"
            value={maxBudget}
            onChange={(e) => setMaxBudget(e.target.value)}
          />
        </div>
        <div className="min-w-[180px] flex-1 space-y-1">
          <Label className="text-xs">关键词</Label>
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="标题、项目、类型"
          />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-3">
          {tasks.length === 0 ? (
            <p className="text-muted-foreground">暂无匹配任务</p>
          ) : (
            tasks.map((task) => (
              <Card
                key={task.id}
                className={`cursor-pointer transition-colors ${
                  active?.id === task.id ? 'border-primary ring-1 ring-primary' : ''
                }`}
                onClick={() => setSelected(task)}
              >
                <CardContent className="flex flex-wrap items-center justify-between gap-2 p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{task.typeLabel}</Badge>
                      <span className="font-semibold">{task.title}</span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {task.brandName} · {formatCurrency(task.budget)} · {formatDate(task.dueDate)} 截止
                    </p>
                  </div>
                  <ShieldCheck className="h-4 w-4 text-emerald-700" />
                </CardContent>
              </Card>
            ))
          )}
        </div>
        {active && (
          <Card className="h-fit">
            <CardHeader>
              <CardTitle className="text-base">任务详情</CardTitle>
              <StatusBadge status={active.status} role="provider" />
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p className="text-muted-foreground">{active.description}</p>
              <div className="space-y-2 rounded-md border p-3">
                <p className="font-medium">验收与交付</p>
                <p>验收标准：{active.acceptanceCriteria?.join('；') || '按双方约定验收'}</p>
                <p>交付物类型：发布链接 + 截图 + 简要说明</p>
                <p>定价方式：{active.pricingMode === 'fixed' ? '一口价' : '报价'}</p>
                <p>返修次数：默认 1 次</p>
                <p>素材完整度：{active.description.length > 20 ? '较完整' : '待补充'}</p>
                <p>商家响应 SLA：工作时间内 24h</p>
                <p>结算规则：验收通过后进入结算</p>
              </div>
              {active.pricingMode === 'quote' && active.status === 'open' && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="text-xs">报价金额</Label>
                    <Input value={quoteAmount} onChange={(e) => setQuoteAmount(e.target.value)} />
                  </div>
                  <div>
                    <Label className="text-xs">交付天数</Label>
                    <Input value={quoteDays} onChange={(e) => setQuoteDays(e.target.value)} />
                  </div>
                </div>
              )}
              <ProviderMarketplaceActionButtons
                task={active}
                busy={busy}
                onAction={handleAction}
              />
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
