import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ExternalLink, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  websiteOrderApi,
  websiteOrderPreviewSrc,
  type WebsiteOrder,
} from '@/api/website-order-api'
import { trackEvent } from '@/lib/analytics'
import {
  websiteOrderStatusLabel,
  websiteOrderStatusTone,
} from '@/lib/website-order-status'

const POLL_MS = 2500

const toneMap = {
  default: 'secondary' as const,
  warning: 'warning' as const,
  success: 'success' as const,
  danger: 'danger' as const,
  info: 'info' as const,
}

type OrderDetail = WebsiteOrder & {
  revisions: Array<{ id: string; content: string; createdAt: string }>
}

export default function PublisherWebsiteOrderShowPage() {
  const { orderId = '' } = useParams()
  const [order, setOrder] = useState<OrderDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [revision, setRevision] = useState('')
  const [domain, setDomain] = useState('')
  const [deployNotes, setDeployNotes] = useState('')
  const generatedTracked = useRef(false)

  const load = useCallback(async () => {
    if (!orderId) return
    const data = await websiteOrderApi.get(orderId)
    setOrder(data)
    if (
      !generatedTracked.current &&
      data.status === 'pending_confirm' &&
      data.previewHtml
    ) {
      generatedTracked.current = true
      trackEvent('website_ai_generate_success', { order_id: orderId, brand_id: data.brandId })
    }
  }, [orderId])

  useEffect(() => {
    setLoading(true)
    void load().finally(() => setLoading(false))
  }, [load])

  useEffect(() => {
    if (!order || order.status !== 'ai_generating') return
    const timer = window.setInterval(() => void load(), POLL_MS)
    return () => window.clearInterval(timer)
  }, [order?.status, load])

  const confirmPreview = async () => {
    if (!orderId) return
    setBusy(true)
    try {
      await websiteOrderApi.confirmPreview(orderId)
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : '确认失败')
    } finally {
      setBusy(false)
    }
  }

  const submitRevision = async () => {
    if (!orderId || !revision.trim()) return
    setBusy(true)
    try {
      await websiteOrderApi.addRevision(orderId, revision)
      trackEvent('website_revision_submit', { order_id: orderId })
      setRevision('')
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : '提交失败')
    } finally {
      setBusy(false)
    }
  }

  const submitDeploy = async () => {
    if (!orderId) return
    setBusy(true)
    try {
      await websiteOrderApi.submitDeployRequest(orderId, { domain, notes: deployNotes })
      trackEvent('website_deploy_request', { order_id: orderId })
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : '提交失败')
    } finally {
      setBusy(false)
    }
  }

  const acceptDelivery = async () => {
    if (!orderId || !confirm('确认验收本次网站交付？')) return
    setBusy(true)
    try {
      await websiteOrderApi.accept(orderId)
      trackEvent('website_order_accept', { order_id: orderId })
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : '验收失败')
    } finally {
      setBusy(false)
    }
  }

  const retryGenerate = async () => {
    if (!orderId) return
    setBusy(true)
    try {
      await websiteOrderApi.generate(orderId)
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : '生成失败')
    } finally {
      setBusy(false)
    }
  }

  if (loading || !order) {
    return <p className="text-muted-foreground">加载订单…</p>
  }

  const materials = order.materials as Record<string, string>
  const previewSrc = websiteOrderPreviewSrc(orderId)
  const canConfirm = order.status === 'pending_confirm' && order.previewHtml && !order.previewConfirmedAt
  const showDeployForm =
    !!order.previewConfirmedAt &&
    !['deploy_requested', 'internal_processing', 'acceptance_pending', 'completed'].includes(
      order.status,
    )
  const canAccept = order.status === 'acceptance_pending' || order.status === 'deployed'

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            to="/publisher/website-orders"
            className="text-sm text-muted-foreground hover:text-primary"
          >
            ‹ 网站订单列表
          </Link>
          <h1 className="mt-2 text-2xl font-bold">{order.brandName} · 网站订单</h1>
          <p className="text-sm text-muted-foreground">ID {order.id}</p>
        </div>
        <Badge variant={toneMap[websiteOrderStatusTone(order.status)]}>
          {websiteOrderStatusLabel(order.status)}
        </Badge>
      </div>

      {order.status === 'ai_generating' && (
        <Card className="border-blue-200 bg-blue-50/40">
          <CardContent className="flex items-center gap-3 pt-6">
            <RefreshCw className="h-4 w-4 animate-spin text-primary" />
            <p className="text-sm">AI 正在生成网页预览，请稍候…</p>
          </CardContent>
        </Card>
      )}

      {order.status === 'generate_failed' && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-6">
            <p className="text-sm text-destructive">{order.generateError ?? '生成失败'}</p>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => void retryGenerate()}>
              重新生成
            </Button>
          </CardContent>
        </Card>
      )}

      {order.previewHtml && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">网页预览</CardTitle>
            <Button variant="outline" size="sm" asChild>
              <a href={previewSrc} target="_blank" rel="noreferrer">
                <ExternalLink className="mr-1 h-4 w-4" />
                新窗口打开
              </a>
            </Button>
          </CardHeader>
          <CardContent>
            <iframe
              title="网页预览"
              src={previewSrc}
              className="h-[420px] w-full rounded-md border bg-white"
              sandbox="allow-scripts allow-same-origin"
            />
            {canConfirm && (
              <Button className="mt-4" disabled={busy} onClick={() => void confirmPreview()}>
                确认预览满意
              </Button>
            )}
            {order.previewConfirmedAt && (
              <p className="mt-2 text-xs text-muted-foreground">
                已于 {order.previewConfirmedAt.slice(0, 16).replace('T', ' ')} 确认预览
              </p>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">材料与要求</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            <span className="text-muted-foreground">页面类型：</span>
            {order.pageType} · {order.pageGoal}
          </p>
          <p className="whitespace-pre-wrap">{materials.copyText ?? '—'}</p>
          {materials.referenceUrl && (
            <p className="text-primary">{materials.referenceUrl}</p>
          )}
        </CardContent>
      </Card>

      {order.revisions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">修改意见</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {order.revisions.map((r) => (
              <p key={r.id} className="rounded-md border p-3 text-sm">
                {r.content}
              </p>
            ))}
          </CardContent>
        </Card>
      )}

      {['pending_confirm', 'revision_requested'].includes(order.status) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">提交修改意见</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Textarea value={revision} onChange={(e) => setRevision(e.target.value)} />
            <Button disabled={busy} onClick={() => void submitRevision()}>
              提交修改
            </Button>
          </CardContent>
        </Card>
      )}

      {showDeployForm && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">部署要求</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <Label>域名</Label>
              <Input value={domain} onChange={(e) => setDomain(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>环境、上线时间、备案说明</Label>
              <Textarea value={deployNotes} onChange={(e) => setDeployNotes(e.target.value)} />
            </div>
            <Button disabled={busy} onClick={() => void submitDeploy()}>
              提交部署需求
            </Button>
          </CardContent>
        </Card>
      )}

      {order.deployedUrl && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">交付结果</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>
              线上链接：
              <a
                href={order.deployedUrl}
                target="_blank"
                rel="noreferrer"
                className="text-primary hover:underline"
              >
                {order.deployedUrl}
              </a>
            </p>
            {order.deliveryNote && (
              <p className="text-muted-foreground">{order.deliveryNote}</p>
            )}
            {canAccept && (
              <Button disabled={busy} onClick={() => void acceptDelivery()}>
                确认验收
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {order.status === 'need_material' && order.deliveryNote && (
        <Card className="border-amber-200 bg-amber-50/50">
          <CardContent className="pt-6 text-sm text-amber-900">
            <p className="font-medium">平台要求补充材料</p>
            <p className="mt-1">{order.deliveryNote}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              请更新材料后重新提交（联系客服或在 Web 端补充上传）
            </p>
          </CardContent>
        </Card>
      )}

      {order.status === 'deploy_requested' && (
        <p className="text-sm text-muted-foreground">部署需求已提交，内部团队处理中…</p>
      )}
    </div>
  )
}
