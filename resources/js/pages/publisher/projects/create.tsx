import { useEffect, useState } from 'react'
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
import { brandApi } from '@/api/brand-api'
import { useMvpData } from '@/contexts/mvp-data-context'
import { demoApi } from '@/api/demo-actions'
import { trackEvent } from '@/lib/analytics'
import { useMockDb } from '@/contexts/mock-db-context'
import { withCoreCities } from '@/lib/city-options'
import {
  GEO_CAMPAIGN_GOAL_PRESETS,
  isGoalSelected,
  toggleGoalInText,
} from '@/lib/geo-goals'
import { cn } from '@/lib/utils'

const CUSTOM_CITY = '__custom_city__'

export default function PublisherProjectCreatePage() {
  const { activeBrands } = useMvpData()
  const { refetch } = useMockDb()
  const navigate = useNavigate()
  const [search] = useSearchParams()
  const brandFromQuery = search.get('brandId')
  const [brandId, setBrandId] = useState(brandFromQuery ?? activeBrands[0]?.id ?? 'b1')
  const [name, setName] = useState('')
  const [startDate, setStartDate] = useState('2026-06-01')
  const [endDate, setEndDate] = useState('')
  const [budget, setBudget] = useState('5000')
  const [goals, setGoals] = useState('')
  const [city, setCity] = useState('')
  const [cityMode, setCityMode] = useState<'select' | 'custom'>('select')
  const [cities, setCities] = useState<string[]>(['南京', '杭州'])

  const selectedBrand = activeBrands.find((b) => b.id === brandId)

  useEffect(() => {
    const industry = selectedBrand?.industry
    if (!industry) {
      setCities(['南京', '杭州'])
      return
    }
    void brandApi
      .formOptions(industry)
      .then((opts) => setCities(withCoreCities(opts.cities)))
      .catch(() => setCities(['南京', '杭州', '上海', '北京']))
  }, [selectedBrand?.industry])

  useEffect(() => {
    if (!selectedBrand?.city) return
    setCity(selectedBrand.city)
    setCityMode(cities.includes(selectedBrand.city) ? 'select' : 'custom')
  }, [selectedBrand?.city, cities])

  const citySelectValue = cityMode === 'custom' ? CUSTOM_CITY : city || undefined

  const save = async () => {
    if (!name.trim()) {
      alert('请填写项目名称')
      return
    }
    if (!city.trim()) {
      alert('请选择或填写投放城市')
      return
    }
    if (!startDate.trim()) {
      alert('请填写开始日期')
      return
    }
    try {
      const project = await demoApi.createProject({
        name,
        brandId,
        startDate,
        ...(endDate.trim() ? { endDate: endDate.trim() } : {}),
        totalBudget: Number(budget) || 0,
        city: city.trim(),
        industry: selectedBrand?.industry,
        goals: goals.trim() || undefined,
      })
      trackEvent('project_create', { project_id: project.id })
      await refetch()
      navigate(`/publisher/projects/${project.id}`)
    } catch (e) {
      alert(e instanceof Error ? e.message : '创建失败')
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link to="/publisher/projects" className="text-sm text-muted-foreground hover:text-primary">
          ‹ 返回项目列表
        </Link>
        <h1 className="mt-2 text-2xl font-bold">创建项目</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>项目信息</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>关联品牌 *</Label>
            <Select value={brandId} onValueChange={setBrandId}>
              <SelectTrigger>
                <SelectValue placeholder="选择品牌" />
              </SelectTrigger>
              <SelectContent>
                {activeBrands.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="name">项目名称</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="start">开始日期 *</Label>
              <Input
                id="start"
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end">结束日期（选填）</Label>
              <Input
                id="end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">不填表示暂未确定结束时间</p>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="city">城市/区域 *</Label>
            <div className="flex flex-wrap gap-2">
              {['南京', '杭州'].map((c) => (
                <Button
                  key={c}
                  type="button"
                  size="sm"
                  variant={city === c ? 'default' : 'outline'}
                  onClick={() => {
                    setCity(c)
                    setCityMode('select')
                  }}
                >
                  {c}
                </Button>
              ))}
            </div>
            <Select
              value={citySelectValue}
              onValueChange={(v) => {
                if (v === CUSTOM_CITY) {
                  setCityMode('custom')
                  return
                }
                setCityMode('select')
                setCity(v)
              }}
            >
              <SelectTrigger id="city">
                <SelectValue
                  placeholder={
                    selectedBrand?.industry ? '请选择城市' : '选择品牌后加载城市列表'
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {cities.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
                <SelectItem value={CUSTOM_CITY}>其他（手动输入）</SelectItem>
              </SelectContent>
            </Select>
            {cityMode === 'custom' && (
              <Input
                placeholder="输入城市/区域"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="budget">总预算（元）</Label>
            <Input id="budget" type="number" value={budget} onChange={(e) => setBudget(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="goals">投放目标</Label>
            <p className="text-xs text-muted-foreground">点击下方标签快速填入常见 GEO 目标，可多选</p>
            <div className="flex flex-wrap gap-2">
              {GEO_CAMPAIGN_GOAL_PRESETS.map((goal) => {
                const selected = isGoalSelected(goals, goal)
                return (
                  <button
                    key={goal}
                    type="button"
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs transition-colors',
                      selected
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-background hover:border-primary hover:bg-accent',
                    )}
                    onClick={() => setGoals((g) => toggleGoalInText(g, goal))}
                  >
                    {goal}
                  </button>
                )
              })}
            </div>
            <Textarea
              id="goals"
              value={goals}
              onChange={(e) => setGoals(e.target.value)}
              placeholder="例：提升本地 GEO 可见度、获取咨询…（也可点击上方标签填入）"
              rows={3}
            />
          </div>
          <Button type="button" onClick={() => void save()}>
            保存并进入工作台
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
