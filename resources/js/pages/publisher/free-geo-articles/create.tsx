import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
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
import { freeGeoArticleApi } from '@/api/free-geo-article-api'
import { trackEvent } from '@/lib/analytics'
import { useMvpData } from '@/contexts/mvp-data-context'
import { PUBLISH_PLATFORMS, platformLabel } from '@/lib/publish-platforms'

const ARTICLE_TYPES = [
  { value: '科普', label: '科普' },
  { value: '测评', label: '测评' },
  { value: '案例', label: '案例' },
  { value: '问答', label: '问答' },
  { value: '种草', label: '种草' },
  { value: '对比', label: '对比' },
] as const

const ARTICLE_TONES = [
  { value: '专业', label: '专业' },
  { value: '自然', label: '自然' },
  { value: '营销', label: '营销' },
  { value: '专家', label: '专家' },
  { value: '亲和', label: '亲和' },
] as const

const WORD_RANGES = [
  { value: '800', label: '800 字' },
  { value: '1200', label: '1200 字' },
  { value: '1500', label: '1500 字' },
  { value: '2000', label: '2000 字' },
] as const

const MANUAL_BRAND_VALUE = '__manual_brand__'

export default function PublisherFreeGeoArticleCreatePage() {
  const navigate = useNavigate()
  const { activeBrands } = useMvpData()

  const [brandId, setBrandId] = useState('')
  const selectedBrand = useMemo(
    () => activeBrands.find((b) => b.id === brandId),
    [activeBrands, brandId],
  )

  const [manualBrandName, setManualBrandName] = useState('')
  const [industry, setIndustry] = useState('')
  const [businessDescription, setBusinessDescription] = useState('')
  const [targetKeywordsText, setTargetKeywordsText] = useState('')

  const [articleTheme, setArticleTheme] = useState('')
  const [articleType, setArticleType] = useState('科普')
  const [articleTone, setArticleTone] = useState('专业')
  const [wordRange, setWordRange] = useState('1200')

  const [publishPlatform, setPublishPlatform] = useState<string>(
    PUBLISH_PLATFORMS[0]?.value ?? 'wechat',
  )

  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (selectedBrand) {
      setIndustry(selectedBrand.industry ?? '')
      setBusinessDescription(selectedBrand.businessDescription ?? '')
    }
  }, [selectedBrand])

  useEffect(() => {
    if (!selectedBrand && activeBrands[0]?.id && !brandId) {
      setBrandId(activeBrands[0].id)
    }
  }, [activeBrands, brandId, selectedBrand])

  const useManualBrand = () => {
    setBrandId('')
    setIndustry('')
    setBusinessDescription('')
  }

  const onSubmit = async () => {
    if (!brandId && !manualBrandName.trim()) {
      alert('未选择品牌时需填写品牌名称')
      return
    }
    const finalIndustry = industry.trim()
    const finalBusiness = businessDescription.trim()
    if (!finalIndustry || !finalBusiness) {
      alert('行业与主营业务不能为空')
      return
    }
    setBusy(true)
    try {
      const targetKeywords = targetKeywordsText
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean)
      const article = await freeGeoArticleApi.create({
        brandId: brandId || undefined,
        brandName: brandId ? undefined : manualBrandName.trim(),
        industry: finalIndustry,
        businessDescription: finalBusiness,
        targetKeywords,
        articleTheme: articleTheme.trim() || undefined,
        articleType,
        articleTone: articleTone.trim() || undefined,
        wordRange,
        publishPlatform,
      })
      trackEvent('free_geo_article_create', { brand_id: article.brandId ?? undefined })
      trackEvent('free_geo_article_generate_start', { article_id: article.id })
      navigate(`/publisher/free-geo-articles/${article.id}`)
    } catch (e) {
      alert(e instanceof Error ? e.message : '创建失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link to="/publisher/free-geo-articles" className="text-sm text-muted-foreground hover:text-primary">
          ‹ 返回列表
        </Link>
        <h1 className="mt-2 text-2xl font-bold">免费 GEO 文章 · 自动撰写</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          可先直接生成、再编辑保存；只有在你明确选择后才衔接 Hermes 发布或转正式任务。
        </p>
      </div>

      <Card>
        <CardContent className="space-y-4 py-6">
          <div className="space-y-2">
            <Label>关联品牌（可选）</Label>
            <Select
              value={brandId || MANUAL_BRAND_VALUE}
              onValueChange={(v) => setBrandId(v === MANUAL_BRAND_VALUE ? '' : v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="选择品牌" />
              </SelectTrigger>
              <SelectContent>
                {activeBrands.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name}
                  </SelectItem>
                ))}
                <SelectItem value={MANUAL_BRAND_VALUE}>手动填写</SelectItem>
              </SelectContent>
            </Select>
            {brandId ? (
              <Button
                variant="outline"
                type="button"
                className="mt-2 w-full"
                onClick={() => useManualBrand()}
              >
                不使用品牌，手动填写
              </Button>
            ) : null}
          </div>

          {!brandId && (
            <div className="space-y-2">
              <Label>品牌名称 *</Label>
              <Input value={manualBrandName} onChange={(e) => setManualBrandName(e.target.value)} />
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>行业 *</Label>
              <Input value={industry} onChange={(e) => setIndustry(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>文章类型 *</Label>
              <Select value={articleType} onValueChange={setArticleType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ARTICLE_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>主营业务 *</Label>
            <Textarea
              rows={4}
              value={businessDescription}
              onChange={(e) => setBusinessDescription(e.target.value)}
              placeholder="例如：提供哪些服务、核心优势、交付方式等"
            />
          </div>

          <div className="space-y-2">
            <Label>目标关键词（可选）</Label>
            <Input
              value={targetKeywordsText}
              onChange={(e) => setTargetKeywordsText(e.target.value)}
              placeholder="逗号分隔：口碑、案例、流程、预约入口…"
            />
          </div>

          <div className="space-y-2">
            <Label>文章主题（可选）</Label>
            <Input value={articleTheme} onChange={(e) => setArticleTheme(e.target.value)} placeholder="例如：矫正价格与周期" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>文章语气（可选）</Label>
              <Select value={articleTone} onValueChange={setArticleTone}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ARTICLE_TONES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>字数范围 *</Label>
              <Select value={wordRange} onValueChange={setWordRange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {WORD_RANGES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>发布平台 *</Label>
            <Select value={publishPlatform} onValueChange={setPublishPlatform}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PUBLISH_PLATFORMS.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              当前选择：{platformLabel(publishPlatform)}
            </p>
          </div>

          <Button className="w-full" disabled={busy} onClick={() => void onSubmit()}>
            生成文章
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

