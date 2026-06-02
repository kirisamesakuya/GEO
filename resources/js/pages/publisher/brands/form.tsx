import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Globe, Sparkles } from 'lucide-react'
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
import { brandApi, type BrandWebsiteFetchResult } from '@/api/brand-api'
import { BrandWebsiteFetchDialog } from '@/components/publisher/brand-website-fetch-dialog'
import { useMvpData } from '@/contexts/mvp-data-context'
import { trackEvent } from '@/lib/analytics'
import { withCoreCities } from '@/lib/city-options'
import type { Brand } from '@/types'

const CUSTOM_INDUSTRY = '__custom__'
const CUSTOM_CITY = '__custom_city__'

export default function PublisherBrandFormPage() {
  const { brandId } = useParams()
  const isEdit = Boolean(brandId)
  const navigate = useNavigate()
  const { getBrand, upsertBrand } = useMvpData()
  const existing = brandId ? getBrand(brandId) : undefined

  const [form, setForm] = useState<Omit<Brand, 'status' | 'hasProjects'>>({
    id: brandId ?? `b-${Date.now()}`,
    name: '',
    industry: '',
    city: '',
    businessDescription: '',
    competitors: '',
    keywords: '',
    website: '',
  })
  const [industries, setIndustries] = useState<string[]>([])
  const [cities, setCities] = useState<string[]>([])
  const [industryMode, setIndustryMode] = useState<'select' | 'custom'>('select')
  const [cityMode, setCityMode] = useState<'select' | 'custom'>('select')
  const [aiHint, setAiHint] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [websiteInput, setWebsiteInput] = useState('')
  const [websiteLoading, setWebsiteLoading] = useState(false)
  const [websitePreviewOpen, setWebsitePreviewOpen] = useState(false)
  const [websitePreview, setWebsitePreview] = useState<BrandWebsiteFetchResult | null>(null)

  const loadCities = useCallback(async (industry: string) => {
    try {
      const opts = await brandApi.formOptions(industry || undefined)
      setIndustries(opts.industries)
      setCities(withCoreCities(opts.cities))
    } catch {
      setIndustries(['医美/口腔', '教育', '企业服务/SaaS', '本地生活服务'])
      setCities(['南京', '杭州', '上海', '北京'])
    }
  }, [])

  useEffect(() => {
    void loadCities(form.industry)
  }, [form.industry, loadCities])

  useEffect(() => {
    if (existing) {
      setForm({
        id: existing.id,
        name: existing.name,
        industry: existing.industry,
        city: existing.city ?? '',
        businessDescription: existing.businessDescription,
        competitors: existing.competitors ?? '',
        keywords: existing.keywords ?? '',
        website: existing.website ?? '',
      })
      setWebsiteInput(existing.website ?? '')
    }
  }, [existing])

  useEffect(() => {
    if (!existing || industries.length === 0) return
    setIndustryMode(industries.includes(existing.industry) ? 'select' : 'custom')
    setCityMode(
      !existing.city
        ? 'select'
        : cities.includes(existing.city)
          ? 'select'
          : 'custom',
    )
  }, [existing, industries, cities])

  const applyWebsitePreview = async () => {
    if (!websitePreview) return
    setForm((f) => ({
      ...f,
      website: websitePreview.website,
      name: websitePreview.name,
      industry: websitePreview.industry,
      city: websitePreview.city,
      businessDescription: websitePreview.businessDescription,
      competitors: websitePreview.competitors,
      keywords: websitePreview.keywords,
    }))
    setWebsiteInput(websitePreview.website)
    if (industries.includes(websitePreview.industry)) {
      setIndustryMode('select')
    } else {
      setIndustryMode('custom')
    }
    const opts = await brandApi.formOptions(websitePreview.industry)
    setIndustries(opts.industries)
    setCities(opts.cities)
    setCityMode(opts.cities.includes(websitePreview.city) ? 'select' : 'custom')
    setAiHint(websitePreview.reasoning)
    setWebsitePreviewOpen(false)
    trackEvent('brand_update', { action: 'website_fetch_apply', brand_id: form.id })
  }

  const fetchFromWebsite = async () => {
    if (!websiteInput.trim()) {
      alert('请先输入品牌官网地址')
      return
    }
    setWebsitePreviewOpen(true)
    setWebsiteLoading(true)
    setWebsitePreview(null)
    try {
      const res = await brandApi.fetchFromWebsite(websiteInput)
      setWebsitePreview(res)
      trackEvent('brand_update', { action: 'website_fetch', brand_id: form.id })
    } catch (e) {
      setWebsitePreviewOpen(false)
      alert(e instanceof Error ? e.message : '官网抓取失败')
    } finally {
      setWebsiteLoading(false)
    }
  }

  const runAiAssist = async (scope: 'keywords' | 'all') => {
    if (!form.name.trim() && !form.businessDescription.trim()) {
      alert('请先填写品牌名称或主营业务')
      return
    }
    setAiLoading(true)
    setAiHint('')
    try {
      const res = await brandApi.aiAssist({
        name: form.name,
        industry: form.industry || undefined,
        city: form.city || undefined,
        businessDescription: form.businessDescription,
        competitors: form.competitors || undefined,
      })
      trackEvent('brand_update', { action: 'ai_assist', brand_id: form.id })
      setForm((f) => ({
        ...f,
        industry: scope === 'all' || !f.industry ? res.industry : f.industry,
        city: scope === 'all' || !f.city ? res.city : f.city,
        keywords: res.keywords,
        competitors: scope === 'all' || !f.competitors ? res.competitors : f.competitors,
      }))
      if (industries.includes(res.industry)) {
        setIndustryMode('select')
      } else {
        setIndustryMode('custom')
      }
      if (cities.includes(res.city)) {
        setCityMode('select')
      } else {
        setCityMode('custom')
      }
      setAiHint(res.reasoning)
      await loadCities(res.industry)
    } catch (e) {
      alert(e instanceof Error ? e.message : 'AI 辅助生成失败')
    } finally {
      setAiLoading(false)
    }
  }

  const save = async () => {
    if (!form.name.trim() || !form.industry.trim() || !form.businessDescription.trim()) {
      alert('请填写品牌名称、行业和主营业务')
      return
    }
    await upsertBrand({
      ...form,
      status: existing?.status ?? 'active',
      hasProjects: existing?.hasProjects,
    })
    navigate('/publisher/brands')
  }

  const industrySelectValue =
    industryMode === 'custom' ? CUSTOM_INDUSTRY : form.industry || undefined
  const citySelectValue = cityMode === 'custom' ? CUSTOM_CITY : form.city || undefined

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link to="/publisher/brands" className="text-sm text-muted-foreground hover:text-primary">
        ‹ 返回品牌列表
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">{isEdit ? '编辑品牌' : '新增品牌'}</h1>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={aiLoading}
          onClick={() => void runAiAssist('all')}
        >
          <Sparkles className="mr-1 h-4 w-4" />
          {aiLoading ? '生成中…' : 'AI 智能填充'}
        </Button>
      </div>
      {aiHint && (
        <p className="rounded-md border border-primary/20 bg-accent/30 px-3 py-2 text-xs text-muted-foreground">
          {aiHint}
        </p>
      )}

      <BrandWebsiteFetchDialog
        result={websitePreview}
        open={websitePreviewOpen}
        loading={websiteLoading}
        onOpenChange={(open) => {
          setWebsitePreviewOpen(open)
          if (!open) {
            setWebsitePreview(null)
            setWebsiteLoading(false)
          }
        }}
        onApply={() => void applyWebsitePreview()}
      />

      <Card className="border-primary/20 bg-accent/10">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Globe className="h-4 w-4 text-primary" />
            从官网获取信息
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            输入品牌官网 URL，系统抓取页面摘要并生成行业、业务与关键词建议；确认后再写入下方表单。
          </p>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 sm:flex-row">
          <Input
            type="url"
            placeholder="https://www.example-dental.com"
            value={websiteInput}
            onChange={(e) => setWebsiteInput(e.target.value)}
            className="flex-1"
          />
          <Button
            type="button"
            variant="secondary"
            disabled={websiteLoading}
            onClick={() => void fetchFromWebsite()}
          >
            {websiteLoading ? '抓取中…' : '抓取并预览'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>品牌基础资料</CardTitle>
          <p className="text-sm text-muted-foreground">
            行业、城市请从筛选列表选择；也可使用上方官网抓取或右侧 AI 智能填充（PRD §5.2）
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="website">官网地址</Label>
            <Input
              id="website"
              type="url"
              placeholder="https://"
              value={form.website ?? ''}
              onChange={(e) => {
                setForm((f) => ({ ...f, website: e.target.value }))
                setWebsiteInput(e.target.value)
              }}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="name">品牌名称 *</Label>
            <Input
              id="name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="industry">行业 *</Label>
              <Select
                value={industrySelectValue}
                onValueChange={(v) => {
                  if (v === CUSTOM_INDUSTRY) {
                    setIndustryMode('custom')
                    return
                  }
                  setIndustryMode('select')
                  setForm((f) => ({ ...f, industry: v, city: '' }))
                  setCityMode('select')
                }}
              >
                <SelectTrigger id="industry">
                  <SelectValue placeholder="请选择行业" />
                </SelectTrigger>
                <SelectContent>
                  {industries.map((ind) => (
                    <SelectItem key={ind} value={ind}>
                      {ind}
                    </SelectItem>
                  ))}
                  <SelectItem value={CUSTOM_INDUSTRY}>其他（手动输入）</SelectItem>
                </SelectContent>
              </Select>
              {industryMode === 'custom' && (
                <Input
                  placeholder="输入行业"
                  value={form.industry}
                  onChange={(e) => {
                    setForm((f) => ({ ...f, industry: e.target.value }))
                    void loadCities(e.target.value)
                  }}
                />
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="city">城市/区域</Label>
              <div className="flex flex-wrap gap-2">
                {['南京', '杭州'].map((c) => (
                  <Button
                    key={c}
                    type="button"
                    size="sm"
                    variant={form.city === c ? 'default' : 'outline'}
                    disabled={!form.industry}
                    onClick={() => {
                      setCityMode('select')
                      setForm((f) => ({ ...f, city: c }))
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
                  setForm((f) => ({ ...f, city: v }))
                }}
                disabled={!form.industry}
              >
                <SelectTrigger id="city">
                  <SelectValue placeholder={form.industry ? '请选择城市' : '请先选择行业'} />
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
                  value={form.city}
                  onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                />
              )}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="biz">主营业务 *</Label>
            <Textarea
              id="biz"
              value={form.businessDescription}
              onChange={(e) => setForm((f) => ({ ...f, businessDescription: e.target.value }))}
              placeholder="例：牙齿矫正、种植牙、儿童齿科"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="comp">竞品</Label>
            <Input
              id="comp"
              value={form.competitors}
              onChange={(e) => setForm((f) => ({ ...f, competitors: e.target.value }))}
              placeholder="可留空，由 AI 辅助生成"
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="kw">目标关键词</Label>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={aiLoading}
                onClick={() => void runAiAssist('keywords')}
              >
                <Sparkles className="mr-1 h-3.5 w-3.5" />
                AI 生成关键词
              </Button>
            </div>
            <Input
              id="kw"
              value={form.keywords}
              onChange={(e) => setForm((f) => ({ ...f, keywords: e.target.value }))}
              placeholder="点击「AI 生成关键词」或「AI 智能填充」"
            />
          </div>
          <Button type="button" onClick={() => void save()}>
            保存
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
