import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { PAID_AD_TASK_TYPES, PRICING_MODES } from '@/lib/task-types'
import { demoApi } from '@/api/demo-actions'
import { trackEvent } from '@/lib/analytics'
import { useMockDb } from '@/contexts/mock-db-context'
import { useMvpData } from '@/contexts/mvp-data-context'
import type { PricingMode, TaskType } from '@/types'

const PAID_PRICING_MODES = PRICING_MODES.filter((m) => m.value !== 'free')

const PAID_TYPE_VALUES = new Set(PAID_AD_TASK_TYPES.map((t) => t.value))

function resolveInitialType(param: string | null): TaskType {
  if (param && PAID_TYPE_VALUES.has(param as TaskType)) {
    return param as TaskType
  }
  return 'soft_ad'
}

export default function PublisherTaskCreatePage() {
  const [params] = useSearchParams()
  const initialBrandId = params.get('brandId') ?? ''
  const projectId = params.get('projectId') ?? undefined
  const initialType = resolveInitialType(params.get('type'))
  const navigate = useNavigate()
  const { refetch } = useMockDb()
  const { activeBrands } = useMvpData()
  const [brandId, setBrandId] = useState(initialBrandId)
  const [type, setType] = useState<TaskType>(initialType)
  const [pricingMode, setPricingMode] = useState<PricingMode>('fixed')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [budget, setBudget] = useState('500')
  const [dueDate, setDueDate] = useState('2026-06-10')
  const [criteria, setCriteria] = useState('发布链接可访问\n内容符合验收标准')

  const selectedBrand = useMemo(
    () => activeBrands.find((b) => b.id === brandId),
    [activeBrands, brandId],
  )

  useEffect(() => {
    if (params.get('type') === 'free_article') {
      const q = brandId ? `?brandId=${brandId}` : ''
      navigate(`/publisher/free-articles/create${q}`, { replace: true })
    }
  }, [params, brandId, navigate])

  useEffect(() => {
    if (!brandId && activeBrands[0]?.id) {
      setBrandId(activeBrands[0].id)
    }
  }, [activeBrands, brandId])

  useEffect(() => {
    if (pricingMode === 'quote') {
      setBudget('0')
    } else if (pricingMode === 'fixed' && budget === '0') {
      setBudget('500')
    }
  }, [pricingMode, budget])

  const submit = async (publish: boolean) => {
    if (!brandId) {
      alert('请选择品牌')
      return
    }
    if (!title.trim() || !description.trim()) {
      alert('请填写标题和描述')
      return
    }
    const budgetNum = Number(budget) || 0
    if (pricingMode === 'fixed' && budgetNum <= 0) {
      alert('一口价任务请填写大于 0 的预算')
      return
    }
    try {
      const task = await demoApi.createTask({
        brandId,
        projectId,
        type,
        title,
        description,
        budget: budgetNum,
        pricingMode,
        dueDate,
        acceptanceCriteria: criteria.split('\n').filter(Boolean),
        publish,
      })
      trackEvent('paid_ad_task_create', {
        task_id: task.id,
        brand_id: brandId,
        type,
        pricing_mode: pricingMode,
      })
      if (publish) trackEvent('task_publish', { task_id: task.id, brand_id: brandId })
      await refetch()
      navigate(`/publisher/tasks/${task.id}`)
    } catch (e) {
      alert(e instanceof Error ? e.message : '保存失败')
    }
  }

  if (activeBrands.length === 0) {
    return (
      <div className="mx-auto max-w-lg space-y-4 text-center">
        <h1 className="text-2xl font-bold">创建付费广告投放任务</h1>
        <p className="text-muted-foreground">请先创建品牌资料</p>
        <Button asChild>
          <Link to="/publisher/brands/create">新增品牌</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link to="/publisher/create" className="text-sm text-muted-foreground hover:text-primary">
        ‹ 返回创建入口
      </Link>
      <div>
        <h1 className="text-2xl font-bold">创建付费广告投放任务</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          任务将发布到接单大厅，由服务方报价或按一口价承接。免费文章请走
          <Link to="/publisher/free-articles/create" className="mx-1 text-primary hover:underline">
            免费文章任务
          </Link>
          流程。
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>投放需求</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>关联品牌</Label>
            <Select value={brandId} onValueChange={setBrandId}>
              <SelectTrigger>
                <SelectValue placeholder="选择品牌" />
              </SelectTrigger>
              <SelectContent>
                {activeBrands.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name} · {b.industry}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedBrand && (
              <p className="text-xs text-muted-foreground">
                默认带入：{selectedBrand.businessDescription}
                {selectedBrand.keywords ? ` · 关键词 ${selectedBrand.keywords}` : ''}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label>投放类型</Label>
            <Select value={type} onValueChange={(v) => setType(v as TaskType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAID_AD_TASK_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="title">标题</Label>
            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="desc">需求描述</Label>
            <Textarea
              id="desc"
              rows={4}
              placeholder="平台、栏目、内容要求、禁止事项等"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>定价方式</Label>
              <Select
                value={pricingMode}
                onValueChange={(v) => setPricingMode(v as PricingMode)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAID_PRICING_MODES.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {pricingMode === 'fixed'
                  ? '一口价：接单方按预算直接承接'
                  : '报价型：由接单方提交报价，您选择合作方'}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="budget">{pricingMode === 'quote' ? '预算上限（可选）' : '预算（元）'}</Label>
              <Input
                id="budget"
                type="number"
                min={pricingMode === 'fixed' ? 1 : 0}
                disabled={pricingMode === 'quote'}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="due">期望完成日期</Label>
            <Input id="due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="criteria">验收标准（每行一条）</Label>
            <Textarea id="criteria" value={criteria} onChange={(e) => setCriteria(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => void submit(false)}>
              保存草稿
            </Button>
            <Button onClick={() => void submit(true)}>发布到任务大厅</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
