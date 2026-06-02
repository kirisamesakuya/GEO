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
import { websiteOrderApi } from '@/api/website-order-api'
import { trackEvent } from '@/lib/analytics'
import { useMvpData } from '@/contexts/mvp-data-context'

const PAGE_TYPES = [
  { value: 'brand_site', label: '品牌官网' },
  { value: 'product', label: '产品页' },
  { value: 'landing', label: '落地页' },
  { value: 'campaign', label: '活动页' },
]

const PAGE_GOALS = [
  { value: 'brand', label: '展示品牌' },
  { value: 'leads', label: '获客' },
  { value: 'convert', label: '转化' },
]

const MAX_FILE = 5 * 1024 * 1024

export default function PublisherWebsiteOrderCreatePage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { activeBrands } = useMvpData()
  const [brandId, setBrandId] = useState(params.get('brandId') ?? '')
  const [pageType, setPageType] = useState('landing')
  const [pageGoal, setPageGoal] = useState('leads')
  const [copyText, setCopyText] = useState('')
  const [referenceUrl, setReferenceUrl] = useState('')
  const [contactInfo, setContactInfo] = useState('')
  const [targetAudience, setTargetAudience] = useState('')
  const [mustModules, setMustModules] = useState('')
  const [bannedWords, setBannedWords] = useState('')
  const [expectedDeliveryAt, setExpectedDeliveryAt] = useState('')
  const [needDomainFiling, setNeedDomainFiling] = useState('unknown')
  const [needThirdPartyScripts, setNeedThirdPartyScripts] = useState('no')
  const [acceptanceCriteria, setAcceptanceCriteria] = useState('')
  const [fileError, setFileError] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!brandId && activeBrands[0]?.id) setBrandId(activeBrands[0].id)
  }, [activeBrands, brandId])

  const onFilePick = (file: File | undefined) => {
    setFileError('')
    setSelectedFile(null)
    if (!file) return
    if (file.size > MAX_FILE) {
      setFileError(`文件 ${file.name} 超过 5MB 上限`)
      return
    }
    setSelectedFile(file)
  }

  const submit = async () => {
    if (!brandId) {
      alert('请选择品牌')
      return
    }
    if (!copyText.trim() && !referenceUrl.trim()) {
      alert('请至少填写文案材料或参考网站')
      return
    }
    setBusy(true)
    try {
      const order = await websiteOrderApi.create({
        brandId,
        pageType,
        pageGoal,
        materials: {
          copyText,
          referenceUrl,
          contactInfo,
          targetAudience,
          mustModules,
          bannedWords,
          expectedDeliveryAt,
          needDomainFiling,
          needThirdPartyScripts,
          acceptanceCriteria,
          fileName: selectedFile?.name,
          fileSize: selectedFile?.size,
        },
        generate: true,
      })
      trackEvent('website_order_create', { order_id: order.id, brand_id: brandId })
      trackEvent('website_material_upload', { order_id: order.id })
      navigate(`/publisher/website-orders/${order.id}`)
    } catch (e) {
      alert(e instanceof Error ? e.message : '创建失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link to="/publisher/create" className="text-sm text-muted-foreground hover:text-primary">
          ‹ 返回创建中心
        </Link>
        <h1 className="mt-2 text-2xl font-bold">创建网站技术订单</h1>
        <p className="text-muted-foreground">上传材料后 AI 生成网页预览，确认后可提交部署需求</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>订单信息</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="website-brand-select">关联品牌</Label>
            <Select value={brandId} onValueChange={setBrandId}>
              <SelectTrigger id="website-brand-select" aria-label="关联品牌">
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
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="website-page-type">页面类型</Label>
              <Select value={pageType} onValueChange={setPageType}>
                <SelectTrigger id="website-page-type" aria-label="页面类型">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAGE_TYPES.map((p) => (
                    <SelectItem key={p.value} value={p.value}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="website-page-goal">页面目标</Label>
              <Select value={pageGoal} onValueChange={setPageGoal}>
                <SelectTrigger id="website-page-goal" aria-label="页面目标">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAGE_GOALS.map((p) => (
                    <SelectItem key={p.value} value={p.value}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="website-copy-text">文案材料</Label>
            <Textarea
              id="website-copy-text"
              rows={5}
              value={copyText}
              onChange={(e) => setCopyText(e.target.value)}
              placeholder="产品介绍、卖点、服务说明等"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="website-reference-url">参考网站</Label>
            <Input
              id="website-reference-url"
              value={referenceUrl}
              onChange={(e) => setReferenceUrl(e.target.value)}
              placeholder="https://"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="website-contact-info">联系方式（页脚展示）</Label>
            <Input
              id="website-contact-info"
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="website-target-audience">目标人群</Label>
            <Input
              id="website-target-audience"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="例如：本地 25-40 岁有口腔护理需求人群"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="website-must-modules">页面必须包含模块</Label>
            <Textarea
              id="website-must-modules"
              rows={3}
              value={mustModules}
              onChange={(e) => setMustModules(e.target.value)}
              placeholder="例如：品牌介绍、医生团队、案例、FAQ、预约表单"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="website-banned-words">品牌禁用词</Label>
            <Input
              id="website-banned-words"
              value={bannedWords}
              onChange={(e) => setBannedWords(e.target.value)}
              placeholder="逗号分隔"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="website-expected-delivery">期望交付时间</Label>
              <Input
                id="website-expected-delivery"
                type="datetime-local"
                value={expectedDeliveryAt}
                onChange={(e) => setExpectedDeliveryAt(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="website-need-domain-filing">是否需要域名/备案</Label>
              <Select value={needDomainFiling} onValueChange={setNeedDomainFiling}>
                <SelectTrigger id="website-need-domain-filing" aria-label="是否需要域名备案">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="yes">需要</SelectItem>
                  <SelectItem value="no">不需要</SelectItem>
                  <SelectItem value="unknown">待确认</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="website-need-third-party">是否需要第三方脚本</Label>
            <Select value={needThirdPartyScripts} onValueChange={setNeedThirdPartyScripts}>
              <SelectTrigger id="website-need-third-party" aria-label="是否需要第三方脚本">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="yes">需要</SelectItem>
                <SelectItem value="no">不需要</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="website-acceptance-criteria">验收标准</Label>
            <Textarea
              id="website-acceptance-criteria"
              rows={4}
              value={acceptanceCriteria}
              onChange={(e) => setAcceptanceCriteria(e.target.value)}
              placeholder="例如：首屏加载<2s，移动端适配，表单可提交，埋点可回传"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="website-file-upload">Logo / 图片（≤5MB）</Label>
            <Input
              id="website-file-upload"
              aria-label="上传 Logo 或图片"
              type="file"
              accept="image/*"
              onChange={(e) => onFilePick(e.target.files?.[0])}
            />
            {selectedFile && (
              <p className="text-xs text-muted-foreground">已选：{selectedFile.name}</p>
            )}
            {fileError && <p className="text-xs text-destructive">{fileError}</p>}
          </div>
          <Button className="w-full" disabled={busy || !!fileError} onClick={() => void submit()}>
            提交并生成预览
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
