import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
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

export default function MiniappOrderCreatePage() {
  const navigate = useNavigate()
  const { activeBrands } = useMvpData()
  const [brandId, setBrandId] = useState('')
  const [pageType, setPageType] = useState('landing')
  const [pageGoal, setPageGoal] = useState('leads')
  const [copyText, setCopyText] = useState('')
  const [referenceUrl, setReferenceUrl] = useState('')
  const [fileError, setFileError] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (activeBrands[0]?.id) setBrandId(activeBrands[0].id)
  }, [activeBrands])

  const onFilePick = (file: File | undefined) => {
    setFileError('')
    setSelectedFile(null)
    if (!file) return
    if (file.size > MAX_FILE) {
      setFileError(`文件 ${file.name} 超过 5MB 上限，请压缩后重试`)
      return
    }
    setSelectedFile(file)
  }

  const submit = async () => {
    if (!brandId) {
      alert('请选择品牌')
      return
    }
    setBusy(true)
    try {
      const order = await websiteOrderApi.create({
        brandId,
        pageType,
        pageGoal,
        materials: { copyText, referenceUrl },
      })
      if (copyText || referenceUrl || selectedFile) {
        let filePayload: Record<string, unknown> = {}
        if (selectedFile) {
          const reader = new FileReader()
          const base64 = await new Promise<string>((resolve, reject) => {
            reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '')
            reader.onerror = reject
            reader.readAsDataURL(selectedFile)
          })
          filePayload = {
            fileName: selectedFile.name,
            fileSize: selectedFile.size,
            fileContentBase64: base64,
          }
        }
        await websiteOrderApi.uploadMaterials(order.id, {
          copyText,
          referenceUrl,
          ...filePayload,
        })
        trackEvent('miniapp_material_upload', { order_id: order.id })
      }
      navigate(`/miniapp/orders/${order.id}`)
    } catch (e) {
      alert(e instanceof Error ? e.message : '创建失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <Link to="/miniapp/articles" className="text-sm text-muted-foreground hover:text-primary">
        ‹ 返回
      </Link>
      <h2 className="text-lg font-bold">创建网站订单</h2>
      <div className="space-y-3">
        <div className="space-y-1">
          <Label>品牌</Label>
          <Select value={brandId} onValueChange={setBrandId}>
            <SelectTrigger>
              <SelectValue />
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
        <div className="space-y-1">
          <Label>页面类型</Label>
          <Select value={pageType} onValueChange={setPageType}>
            <SelectTrigger>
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
        <div className="space-y-1">
          <Label>页面目标</Label>
          <Select value={pageGoal} onValueChange={setPageGoal}>
            <SelectTrigger>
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
        <div className="space-y-1">
          <Label>文案材料</Label>
          <Textarea value={copyText} onChange={(e) => setCopyText(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label>参考网站</Label>
          <Input value={referenceUrl} onChange={(e) => setReferenceUrl(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label>上传图片/Logo（≤5MB）</Label>
          <Input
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
          提交材料
        </Button>
      </div>
    </div>
  )
}
