import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Download, Settings2, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { GenerateAiPlanDialog } from '@/components/publisher/generate-ai-plan-dialog'
import { geoReportApi } from '@/api/geo-report-api'
import { useMockDb } from '@/contexts/mock-db-context'
import { useMvpData } from '@/contexts/mvp-data-context'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { trackEvent } from '@/lib/analytics'
import type { GeoReportBranding } from '@/types'

type BrandingForm = {
  name: string
  logoUrl: string
  logoFileName: string
  contactInfo: string
  footerText: string
  watermarkText: string
  isDefault: boolean
}

const emptyBrandingForm = (): BrandingForm => ({
  name: '',
  logoUrl: '',
  logoFileName: '',
  contactInfo: '',
  footerText: '',
  watermarkText: '',
  isDefault: false,
})

export default function PublisherGeoReportPage() {
  const { analysisId = '' } = useParams()
  const navigate = useNavigate()
  const { getGeoAnalysis, refreshGeoAnalysis, defaultPlatforms, premiumPlatforms } = useMvpData()
  const platformLabel = (id: string) =>
    [...defaultPlatforms, ...premiumPlatforms].find((p) => p.id === id)?.name ?? id
  const { refetch } = useMockDb()
  const analysis = getGeoAnalysis(analysisId)
  const [planDialogOpen, setPlanDialogOpen] = useState(false)
  const [brandingOptions, setBrandingOptions] = useState<GeoReportBranding[]>([])
  const [selectedBrandingId, setSelectedBrandingId] = useState('')
  const [brandingDialogOpen, setBrandingDialogOpen] = useState(false)
  const [brandingEditingId, setBrandingEditingId] = useState('')
  const [brandingForm, setBrandingForm] = useState<BrandingForm>(emptyBrandingForm())
  const [brandingSaving, setBrandingSaving] = useState(false)
  const [downloading, setDownloading] = useState(false)

  const loadBrandingOptions = async () => {
    const list = await geoReportApi.listBranding()
    setBrandingOptions(list)
    const def = list.find((b) => b.isDefault) ?? list[0]
    if (def && !selectedBrandingId) setSelectedBrandingId(def.id)
  }

  useEffect(() => {
    void loadBrandingOptions()
  }, [])

  useEffect(() => {
    if (!analysisId) return
    if (analysis?.status === 'running') {
      const t = window.setInterval(() => {
        void refreshGeoAnalysis(analysisId).then(() => refetch())
      }, 800)
      return () => clearInterval(t)
    }
    void refreshGeoAnalysis(analysisId)
  }, [analysis?.status, analysisId, refreshGeoAnalysis])

  if (!analysis) {
    return <p>分析记录不存在</p>
  }

  if (analysis.status === 'running') {
    return (
      <div className="space-y-4">
        <Link to="/publisher/geo-analysis" className="text-sm text-muted-foreground hover:text-primary">
          ‹ 返回
        </Link>
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-lg font-medium">GEO 分析进行中…</p>
            <p className="mt-2 text-sm text-muted-foreground">
              正在调用独立 GEO 分析服务（Mock），约 2 秒完成
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (analysis.status === 'failed') {
    return (
      <div className="space-y-4">
        <Link to="/publisher/geo-analysis" className="text-sm text-muted-foreground hover:text-primary">
          ‹ 返回
        </Link>
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle>分析失败</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-destructive">{analysis.errorMessage ?? '未知错误'}</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const canGeneratePlan =
    analysis.status === 'success' || analysis.status === 'partial_success'

  const openAiPlan = () => {
    if (!canGeneratePlan) return
    if (analysis.projectId) {
      trackEvent('ai_plan_generate', {
        project_id: analysis.projectId,
        analysis_id: analysis.id,
        source: 'geo_report_direct',
      })
      navigate(`/publisher/projects/${analysis.projectId}/ai-plan?analysisId=${analysis.id}`)
      return
    }
    setPlanDialogOpen(true)
  }

  const downloadPdf = async () => {
    if (!analysisId || !selectedBrandingId) return
    setDownloading(true)
    try {
      const result = await geoReportApi.requestDownload(analysisId, selectedBrandingId)
      trackEvent('geo_report_download', {
        analysis_id: analysisId,
        brand_id: analysis?.brandId,
        branding_id: selectedBrandingId,
      })
      await geoReportApi.openReportDocument(analysisId, result.branding.id)
      await refreshGeoAnalysis(analysisId)
    } catch (e) {
      alert(e instanceof Error ? e.message : '下载失败')
    } finally {
      setDownloading(false)
    }
  }

  const openBrandingCreate = () => {
    setBrandingEditingId('')
    setBrandingForm(emptyBrandingForm())
    setBrandingDialogOpen(true)
  }

  const openBrandingEdit = (item: GeoReportBranding) => {
    setBrandingEditingId(item.id)
    setBrandingForm({
      name: item.name,
      logoUrl: item.logoUrl ?? '',
      logoFileName: '',
      contactInfo: item.contactInfo ?? '',
      footerText: item.footerText ?? '',
      watermarkText: item.watermarkText ?? '',
      isDefault: item.isDefault,
    })
    setBrandingDialogOpen(true)
  }

  const saveBranding = async () => {
    if (!brandingForm.name.trim()) {
      alert('请填写标识名称')
      return
    }
    setBrandingSaving(true)
    try {
      const payload = {
        name: brandingForm.name.trim(),
        logoUrl: brandingForm.logoUrl.trim() || undefined,
        contactInfo: brandingForm.contactInfo.trim() || undefined,
        footerText: brandingForm.footerText.trim() || undefined,
        watermarkText: brandingForm.watermarkText.trim() || undefined,
        isDefault: brandingForm.isDefault,
      }
      if (brandingEditingId) {
        await geoReportApi.updateBranding(brandingEditingId, payload)
      } else {
        await geoReportApi.createBranding(payload)
      }
      setBrandingDialogOpen(false)
      await loadBrandingOptions()
    } catch (e) {
      alert(e instanceof Error ? e.message : '保存失败')
    } finally {
      setBrandingSaving(false)
    }
  }

  const onLogoFileChange = async (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      alert('请上传图片格式附件')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      alert('Logo 附件请控制在 2MB 以内')
      return
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result ?? ''))
      reader.onerror = () => reject(new Error('读取附件失败'))
      reader.readAsDataURL(file)
    })
    setBrandingForm((prev) => ({
      ...prev,
      logoUrl: dataUrl,
      logoFileName: file.name,
    }))
  }

  return (
    <div className="space-y-6">
      <Link to="/publisher/geo-analysis" className="text-sm text-muted-foreground hover:text-primary">
        ‹ 返回分析列表
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">GEO 分析报告</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {analysis.brandName} · {new Date(analysis.completedAt ?? analysis.createdAt).toLocaleString('zh-CN')}
          </p>
        </div>
        {canGeneratePlan && (
          <Button type="button" onClick={openAiPlan}>
            <Sparkles className="mr-2 h-4 w-4" />
            生成 AI 投放计划
          </Button>
        )}
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Download className="h-4 w-4" />
            下载 PDF 报告
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-4">
          <div className="min-w-[200px] space-y-1">
            <Label className="text-xs">服务商标识</Label>
            <Select value={selectedBrandingId} onValueChange={setSelectedBrandingId}>
              <SelectTrigger>
                <SelectValue placeholder="选择标识" />
              </SelectTrigger>
              <SelectContent>
                {brandingOptions.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name}
                    {b.isDefault ? '（平台默认）' : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button variant="outline" onClick={openBrandingCreate}>
            <Settings2 className="mr-2 h-4 w-4" />
            维护标识
          </Button>
          <Button disabled={downloading || !selectedBrandingId} onClick={() => void downloadPdf()}>
            {downloading ? '准备中…' : '下载 PDF 报告'}
          </Button>
          {analysis.downloadedAt && (
            <p className="text-xs text-muted-foreground">
              已于 {new Date(analysis.downloadedAt).toLocaleString('zh-CN')} 下载
            </p>
          )}
        </CardContent>
      </Card>

      {canGeneratePlan && (
        <Card className="border-primary/30 bg-accent/30">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-primary" />
              下一步：投放计划
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-4">
            <p className="max-w-2xl text-sm text-muted-foreground">
              根据本报告的提及率、内容缺口与投放建议，AI 将生成带排期与预算分配的任务草稿；确认前不会自动发布或扣费。
            </p>
            <Button type="button" onClick={openAiPlan}>
              基于此报告生成计划
            </Button>
          </CardContent>
        </Card>
      )}

      <Dialog open={brandingDialogOpen} onOpenChange={setBrandingDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{brandingEditingId ? '编辑服务商标识' : '新增服务商标识'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="branding-name">标识名称 *</Label>
              <Input
                id="branding-name"
                value={brandingForm.name}
                onChange={(e) => setBrandingForm({ ...brandingForm, name: e.target.value })}
                placeholder="例：XX 口腔增长服务"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="branding-logo-upload">Logo 附件</Label>
                <Input
                  id="branding-logo-upload"
                  type="file"
                  accept="image/*"
                  onChange={(e) => void onLogoFileChange(e.target.files?.[0])}
                />
                <div className="space-y-1">
                  <p className="text-[11px] text-muted-foreground">
                    支持 PNG/JPG/WebP，建议小于 2MB
                  </p>
                  {brandingForm.logoFileName && (
                    <p className="text-xs text-muted-foreground">已上传：{brandingForm.logoFileName}</p>
                  )}
                  {brandingForm.logoUrl && (
                    <div className="flex items-center gap-2">
                      <img
                        src={brandingForm.logoUrl}
                        alt="logo preview"
                        className="h-8 w-8 rounded border object-contain bg-white"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        onClick={() => setBrandingForm({ ...brandingForm, logoUrl: '', logoFileName: '' })}
                      >
                        移除附件
                      </Button>
                    </div>
                  )}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="branding-contact">联系方式</Label>
                <Input
                  id="branding-contact"
                  value={brandingForm.contactInfo}
                  onChange={(e) => setBrandingForm({ ...brandingForm, contactInfo: e.target.value })}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="branding-footer">页脚文案</Label>
                <Input
                  id="branding-footer"
                  value={brandingForm.footerText}
                  onChange={(e) => setBrandingForm({ ...brandingForm, footerText: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="branding-watermark">水印文案</Label>
                <Input
                  id="branding-watermark"
                  value={brandingForm.watermarkText}
                  onChange={(e) => setBrandingForm({ ...brandingForm, watermarkText: e.target.value })}
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={brandingForm.isDefault}
                onChange={(e) => setBrandingForm({ ...brandingForm, isDefault: e.target.checked })}
              />
              设为我的默认标识
            </label>
            {brandingOptions.length > 0 && (
              <div className="space-y-2 rounded-md border p-3">
                <p className="text-xs font-medium text-muted-foreground">已有标识（可编辑）</p>
                <div className="flex flex-wrap gap-2">
                  {brandingOptions.map((b) => (
                    <Button
                      key={b.id}
                      variant="outline"
                      size="sm"
                      onClick={() => openBrandingEdit(b)}
                    >
                      {b.name}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBrandingDialogOpen(false)}>
              取消
            </Button>
            <Button disabled={brandingSaving} onClick={() => void saveBranding()}>
              {brandingSaving ? '保存中…' : '保存'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <GenerateAiPlanDialog
        analysis={analysis}
        open={planDialogOpen}
        onOpenChange={setPlanDialogOpen}
        defaultProjectId={analysis.projectId}
      />

      {analysis.targetPlatforms && analysis.targetPlatforms.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">本次分析平台</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {analysis.targetPlatforms.map((id) => (
              <Badge key={id} variant="secondary">
                {platformLabel(id)}
              </Badge>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">品牌提及率</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{analysis.mentionRate ?? '—'}%</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">排名摘要</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">{analysis.rankSummary}</CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">各 AI 平台</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {analysis.platformResults?.map((p) => (
            <Badge key={p.platform} variant={p.mentioned ? 'success' : 'secondary'}>
              {p.platform} {p.mentioned ? p.rank ?? '已提及' : '未提及'}
            </Badge>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">竞品对比</CardTitle>
        </CardHeader>
        <CardContent className="text-sm">{analysis.competitorSummary}</CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">引用来源</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-inside list-disc text-sm text-muted-foreground">
            {analysis.citationSources?.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">内容缺口</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-inside list-disc text-sm">
            {analysis.contentGaps?.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">投放建议</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-inside list-disc text-sm">
            {analysis.recommendations?.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {canGeneratePlan && (
        <div className="flex flex-wrap gap-2 border-t pt-6">
          <Button type="button" onClick={openAiPlan}>
            <Sparkles className="mr-2 h-4 w-4" />
            生成 AI 投放计划
          </Button>
          <Button variant="outline" asChild>
            <Link to="/publisher/geo-analysis">返回分析列表</Link>
          </Button>
        </div>
      )}
    </div>
  )
}
