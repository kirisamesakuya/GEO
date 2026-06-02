import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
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
import { websiteOrderStatusLabel } from '@/lib/website-order-status'

const POLL_MS = 2500

type OrderDetail = WebsiteOrder & {
  revisions: Array<{ id: string; content: string; createdAt: string }>
}

export default function MiniappOrderShowPage() {
  const { orderId = '' } = useParams()
  const [order, setOrder] = useState<OrderDetail | null>(null)
  const [revision, setRevision] = useState('')
  const [deployNotes, setDeployNotes] = useState('')
  const [domain, setDomain] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => websiteOrderApi.get(orderId).then(setOrder), [orderId])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (!order || order.status !== 'ai_generating') return
    const timer = window.setInterval(() => void load(), POLL_MS)
    return () => window.clearInterval(timer)
  }, [order?.status, load])

  if (!order) return <p className="text-muted-foreground">加载中…</p>

  const materials = order.materials as Record<string, string>
  const previewSrc = websiteOrderPreviewSrc(orderId)
  const canConfirm =
    order.status === 'pending_confirm' && !!order.previewHtml && !order.previewConfirmedAt
  const showDeployForm =
    !!order.previewConfirmedAt &&
    !['deploy_requested', 'internal_processing', 'acceptance_pending', 'completed'].includes(
      order.status,
    )
  const canAccept = order.status === 'acceptance_pending' || order.status === 'deployed'

  const confirmPreview = async () => {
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
    if (!revision.trim()) return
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
    if (!confirm('确认验收本次网站交付？')) return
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

  return (
    <div className="space-y-4">
      <Link to="/miniapp/articles" className="text-sm text-muted-foreground hover:text-primary">
        ‹ 返回
      </Link>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">网站订单</h2>
        <Badge variant="secondary">{websiteOrderStatusLabel(order.status)}</Badge>
      </div>

      {order.status === 'need_material' && order.deliveryNote && (
        <Card className="border-amber-200 bg-amber-50/50">
          <CardContent className="p-3 text-sm text-amber-900">
            <p className="font-medium">需补充材料</p>
            <p className="mt-1">{order.deliveryNote}</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="space-y-1 p-3 text-sm">
          <p>{order.brandName} · {order.pageType}</p>
          <p className="text-muted-foreground">目标：{order.pageGoal}</p>
        </CardContent>
      </Card>

      {order.status === 'ai_generating' ? (
        <p className="text-center text-sm text-muted-foreground">AI 正在生成预览…</p>
      ) : order.previewHtml ? (
        <a href={previewSrc} target="_blank" rel="noreferrer">
          <Button variant="outline" className="w-full">
            查看网页预览（H5）
          </Button>
        </a>
      ) : (
        <p className="text-xs text-muted-foreground">提交材料后将生成 AI 页面预览</p>
      )}

      {canConfirm && (
        <Button className="w-full" disabled={busy} onClick={() => void confirmPreview()}>
          确认预览满意
        </Button>
      )}

      <Card>
        <CardContent className="space-y-2 p-3 text-sm">
          <p className="font-medium">已上传材料</p>
          <p className="text-muted-foreground">{materials.copyText ?? '—'}</p>
          {materials.referenceUrl && <p className="text-primary">{materials.referenceUrl}</p>}
          {materials.fileName && <p className="text-xs">文件：{materials.fileName}</p>}
        </CardContent>
      </Card>

      {order.revisions.length > 0 && (
        <Card>
          <CardContent className="space-y-2 p-3">
            <p className="text-sm font-medium">修改意见历史</p>
            {order.revisions.map((r) => (
              <p key={r.id} className="rounded border p-2 text-xs">
                {r.content}
              </p>
            ))}
          </CardContent>
        </Card>
      )}

      {['pending_confirm', 'revision_requested'].includes(order.status) && (
        <Card>
          <CardContent className="space-y-2 p-3">
            <Label className="text-xs">提交修改意见</Label>
            <Textarea value={revision} onChange={(e) => setRevision(e.target.value)} />
            <Button size="sm" className="w-full" disabled={busy} onClick={() => void submitRevision()}>
              提交修改
            </Button>
          </CardContent>
        </Card>
      )}

      {showDeployForm && (
        <Card>
          <CardContent className="space-y-2 p-3">
            <Label className="text-xs">部署要求</Label>
            <Input placeholder="域名" value={domain} onChange={(e) => setDomain(e.target.value)} />
            <Textarea
              placeholder="环境、上线时间、备案等说明"
              value={deployNotes}
              onChange={(e) => setDeployNotes(e.target.value)}
            />
            <Button size="sm" className="w-full" disabled={busy} onClick={() => void submitDeploy()}>
              提交部署要求
            </Button>
          </CardContent>
        </Card>
      )}

      {order.deployedUrl && (
        <Card>
          <CardContent className="space-y-2 p-3 text-sm">
            <p className="font-medium">交付链接</p>
            <a href={order.deployedUrl} target="_blank" rel="noreferrer" className="text-primary break-all">
              {order.deployedUrl}
            </a>
            {canAccept && (
              <Button size="sm" className="w-full" disabled={busy} onClick={() => void acceptDelivery()}>
                确认验收
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
