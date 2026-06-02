import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Download, Share2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { geoReportApi } from '@/api/geo-report-api'
import { trackEvent } from '@/lib/analytics'
import { useMvpData } from '@/contexts/mvp-data-context'
import type { GeoReportBranding } from '@/types'

export default function MiniappGeoReportPage() {
  const { analysisId = '' } = useParams()
  const { getGeoAnalysis, refreshGeoAnalysis } = useMvpData()
  const analysis = getGeoAnalysis(analysisId)
  const [brandingOptions, setBrandingOptions] = useState<GeoReportBranding[]>([])
  const [selectedBrandingId, setSelectedBrandingId] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void refreshGeoAnalysis(analysisId)
  }, [analysisId, refreshGeoAnalysis])

  useEffect(() => {
    void geoReportApi.listBranding().then((list) => {
      setBrandingOptions(list)
      const def = list.find((b) => b.isDefault) ?? list[0]
      if (def) setSelectedBrandingId(def.id)
    })
  }, [])

  if (!analysis) return <p className="text-muted-foreground">加载中…</p>

  if (analysis.status === 'running') {
    return <p className="text-muted-foreground">分析进行中…</p>
  }

  if (analysis.status === 'failed') {
    return (
      <div className="space-y-4">
        <Link to="/miniapp/geo" className="text-sm text-muted-foreground">‹ 返回</Link>
        <p className="text-destructive">{analysis.errorMessage ?? '分析失败'}</p>
      </div>
    )
  }

  const openReport = async () => {
    if (!selectedBrandingId) return
    setBusy(true)
    try {
      const result = await geoReportApi.requestDownload(analysisId, selectedBrandingId)
      trackEvent('miniapp_report_open', { analysis_id: analysisId, branding_id: selectedBrandingId })
      trackEvent('geo_report_download', { analysis_id: analysisId })
      await geoReportApi.openReportDocument(analysisId, result.branding.id)
    } catch (e) {
      alert(e instanceof Error ? e.message : '打开失败')
    } finally {
      setBusy(false)
    }
  }

  const shareHint = () => {
    alert('演示环境：请使用浏览器打印/分享菜单转发 PDF。正式小程序将调用 wx.shareFileMessage。')
  }

  return (
    <div className="space-y-4">
      <Link to="/miniapp/geo" className="text-sm text-muted-foreground hover:text-primary">
        ‹ 返回
      </Link>
      <h2 className="text-lg font-bold">{analysis.brandName} GEO 报告</h2>

      <Card>
        <CardContent className="space-y-2 p-3">
          <p className="text-3xl font-bold text-primary">{analysis.mentionRate ?? '—'}%</p>
          <p className="text-xs text-muted-foreground">品牌提及率</p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2 p-3 text-sm">
          <p>{analysis.rankSummary}</p>
          <p className="text-muted-foreground">{analysis.competitorSummary}</p>
        </CardContent>
      </Card>

      <Link to={`/publisher/geo-analysis/${analysisId}`}>
        <Button variant="outline" className="w-full">
          查看完整 H5 报告
        </Button>
      </Link>

      <div className="space-y-2">
        <Select value={selectedBrandingId} onValueChange={setSelectedBrandingId}>
          <SelectTrigger>
            <SelectValue placeholder="服务商标识" />
          </SelectTrigger>
          <SelectContent>
            {brandingOptions.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button className="w-full" disabled={busy} onClick={() => void openReport()}>
          <Download className="mr-2 h-4 w-4" />
          打开 / 下载 PDF
        </Button>
        <Button variant="outline" className="w-full" onClick={shareHint}>
          <Share2 className="mr-2 h-4 w-4" />
          分享报告
        </Button>
      </div>
    </div>
  )
}
