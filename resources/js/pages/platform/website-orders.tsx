import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { api } from '@/api/client'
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
import { formatDateTime } from '@/lib/utils'
import type { User } from '@/types'

const toneMap = {
  default: 'secondary' as const,
  warning: 'warning' as const,
  success: 'success' as const,
  danger: 'danger' as const,
  info: 'info' as const,
}

const STATUS_FILTER = [
  { value: 'all', label: '全部' },
  { value: 'deploy_requested', label: '待部署' },
  { value: 'revision_requested', label: '修改中' },
  { value: 'internal_processing', label: '内部处理' },
  { value: 'acceptance_pending', label: '待验收' },
]

export default function PlatformWebsiteOrdersPage() {
  const [searchParams] = useSearchParams()
  const highlightId = searchParams.get('highlight')
  const [orders, setOrders] = useState<WebsiteOrder[]>([])
  const [admins, setAdmins] = useState<User[]>([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [assigneeId, setAssigneeId] = useState('')
  const [deployedUrl, setDeployedUrl] = useState('')
  const [screenshotUrl, setScreenshotUrl] = useState('')
  const [deliveryNote, setDeliveryNote] = useState('')
  const [failReason, setFailReason] = useState('')
  const [needMaterialMsg, setNeedMaterialMsg] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [list, adminUsers] = await Promise.all([
        websiteOrderApi.list(),
        api.get<User[]>('/users?role=platform_admin'),
      ])
      setOrders(list)
      setAdmins(adminUsers)
      if (adminUsers[0]) {
        setAssigneeId((prev) => prev || adminUsers[0].id)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (highlightId) setSelectedId(highlightId)
  }, [highlightId])

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return orders
    return orders.filter((o) => o.status === statusFilter)
  }, [orders, statusFilter])

  const selected = orders.find((o) => o.id === selectedId) ?? null

  const assign = async () => {
    if (!selectedId || !assigneeId) return
    setBusy(true)
    try {
      await websiteOrderApi.assign(selectedId, assigneeId)
      trackEvent('admin_order_assign', { order_id: selectedId, assignee_id: assigneeId })
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : '分配失败')
    } finally {
      setBusy(false)
    }
  }

  const submitDeploySuccess = async () => {
    if (!selectedId || !deployedUrl.trim()) {
      alert('请填写线上链接')
      return
    }
    setBusy(true)
    try {
      await websiteOrderApi.deployResult(selectedId, {
        success: true,
        deployedUrl: deployedUrl.trim(),
        screenshotUrl: screenshotUrl.trim() || undefined,
        deliveryNote: deliveryNote.trim() || undefined,
      })
      trackEvent('admin_deploy_update', { order_id: selectedId, success: true })
      trackEvent('website_deploy_success', { order_id: selectedId })
      setDeployedUrl('')
      setScreenshotUrl('')
      setDeliveryNote('')
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : '回填失败')
    } finally {
      setBusy(false)
    }
  }

  const submitDeployFail = async () => {
    if (!selectedId) return
    setBusy(true)
    try {
      await websiteOrderApi.deployResult(selectedId, {
        success: false,
        failReason: failReason.trim() || '部署失败',
      })
      trackEvent('admin_deploy_update', { order_id: selectedId, success: false })
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : '操作失败')
    } finally {
      setBusy(false)
    }
  }

  const requestMaterial = async () => {
    if (!selectedId || !needMaterialMsg.trim()) {
      alert('请填写补充材料说明')
      return
    }
    setBusy(true)
    try {
      await websiteOrderApi.needMaterial(selectedId, needMaterialMsg.trim())
      setNeedMaterialMsg('')
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : '操作失败')
    } finally {
      setBusy(false)
    }
  }

  const regenerate = async () => {
    if (!selectedId) return
    setBusy(true)
    try {
      await websiteOrderApi.regeneratePreview(selectedId)
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : '重新生成失败')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <p className="text-muted-foreground">加载技术订单…</p>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">网站技术订单</h1>
        <p className="text-muted-foreground">内部分配、部署回填与预览重生成（不进入接单广场）</p>
      </div>

      <div className="flex flex-wrap gap-4">
        <div className="space-y-1">
          <Label className="text-xs">状态筛选</Label>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_FILTER.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card className="min-w-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">订单列表（{filtered.length}）</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <Table className="min-w-[1080px]">
              <TableHeader>
                <TableRow>
                  <TableHead className="whitespace-nowrap">订单 ID</TableHead>
                  <TableHead className="whitespace-nowrap">品牌</TableHead>
                  <TableHead className="whitespace-nowrap">商家</TableHead>
                  <TableHead className="whitespace-nowrap">处理人</TableHead>
                  <TableHead className="whitespace-nowrap">优先级</TableHead>
                  <TableHead className="whitespace-nowrap">客户补充状态</TableHead>
                  <TableHead className="whitespace-nowrap">超时</TableHead>
                  <TableHead className="whitespace-nowrap">最近更新时间</TableHead>
                  <TableHead className="whitespace-nowrap">状态</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center text-muted-foreground">
                      暂无订单
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((o) => (
                    <TableRow
                      key={o.id}
                      className={selectedId === o.id ? 'bg-muted/50' : undefined}
                    >
                      <TableCell className="whitespace-nowrap font-mono text-xs">{o.id}</TableCell>
                      <TableCell className="whitespace-nowrap font-medium">{o.brandName}</TableCell>
                      <TableCell className="whitespace-nowrap text-sm">{o.publisherName ?? '—'}</TableCell>
                      <TableCell className="whitespace-nowrap text-sm">{o.assigneeName ?? '未分配'}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">P1</Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm">
                        {o.status === 'need_material' ? '待客户补充' : '材料完整'}
                      </TableCell>
                      <TableCell>
                        {Date.now() - new Date(o.updatedAt).getTime() > 48 * 60 * 60 * 1000 ? (
                          <Badge variant="warning">疑似超时</Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">正常</span>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {formatDateTime(o.updatedAt)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={toneMap[websiteOrderStatusTone(o.status)]}>
                          {websiteOrderStatusLabel(o.status)}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedId(o.id)}
                          className="text-primary"
                        >
                          打开详情
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelectedId(null)}>
        <DialogContent className="right-0 top-0 h-screen w-full max-w-2xl translate-x-0 translate-y-0 overflow-y-auto rounded-none border-l p-0 data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="border-b px-6 py-4 text-base">
              {selected ? `网站技术订单 · ${selected.id}` : '订单详情'}
            </DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4 px-6 pb-6">
              <div className="flex flex-wrap items-center gap-2 pt-2 text-xs text-muted-foreground">
                <span>品牌：{selected.brandName}</span>
                <span>·</span>
                <span>商家：{selected.publisherName ?? '—'}</span>
                <span>·</span>
                <span>处理人：{selected.assigneeName ?? '未分配'}</span>
                <Badge variant={toneMap[websiteOrderStatusTone(selected.status)]}>
                  {websiteOrderStatusLabel(selected.status)}
                </Badge>
              </div>

              <div className="space-y-2 rounded-md border p-3 text-sm">
                <p className="font-medium">查询（Read）</p>
                <p>页面目标：{selected.pageGoal}</p>
                <p>页面类型：{selected.pageType}</p>
                <p>文案材料：{String(selected.materials.copyText ?? '—')}</p>
                <p>参考网站：{String(selected.materials.referenceUrl ?? '—')}</p>
                <p>联系方式：{String(selected.materials.contactInfo ?? '—')}</p>
                <p>目标人群：{String(selected.materials.targetAudience ?? '—')}</p>
                <p>必含模块：{String(selected.materials.mustModules ?? '—')}</p>
                <p>品牌禁用词：{String(selected.materials.bannedWords ?? '—')}</p>
                <p>期望交付：{String(selected.materials.expectedDeliveryAt ?? '—')}</p>
                <p>域名/备案：{String(selected.materials.needDomainFiling ?? '—')}</p>
                <p>第三方脚本：{String(selected.materials.needThirdPartyScripts ?? '—')}</p>
                <p>验收标准：{String(selected.materials.acceptanceCriteria ?? '—')}</p>
                <p className="text-xs text-muted-foreground">最近更新：{formatDateTime(selected.updatedAt)}</p>
              </div>

              {selected.previewHtml && (
                <div className="space-y-2">
                  <p className="text-sm font-medium">查询预览（Read）</p>
                  <Button variant="outline" size="sm" asChild>
                    <a
                      href={websiteOrderPreviewSrc(selected.id)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      查看预览
                    </a>
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={busy}
                    onClick={() => void regenerate()}
                  >
                    重新生成预览
                  </Button>
                  {selected.generateError && (
                    <p className="text-xs text-destructive">
                      最近生成失败：{selected.generateError}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-2 rounded-md border p-3">
                <p className="text-sm font-medium">修改（Update）- 分配处理人</p>
                <Label className="text-xs">分配内部处理人</Label>
                <Select value={assigneeId} onValueChange={setAssigneeId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {admins.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.displayName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button size="sm" disabled={busy} onClick={() => void assign()}>
                  分配实施
                </Button>
              </div>

              <div className="space-y-2 rounded-md border p-3">
                <p className="text-sm font-medium">修改（Update）- 回填部署结果</p>
                <Label className="text-xs">部署成功回填</Label>
                <Input
                  placeholder="线上链接 *"
                  value={deployedUrl}
                  onChange={(e) => setDeployedUrl(e.target.value)}
                />
                <Input
                  placeholder="截图链接（可选）"
                  value={screenshotUrl}
                  onChange={(e) => setScreenshotUrl(e.target.value)}
                />
                <Textarea
                  placeholder="交付说明"
                  value={deliveryNote}
                  onChange={(e) => setDeliveryNote(e.target.value)}
                />
                <Button size="sm" disabled={busy} onClick={() => void submitDeploySuccess()}>
                  回填部署
                </Button>
              </div>

              <div className="space-y-2 rounded-md border p-3">
                <p className="text-sm font-medium">修改（Update）- 要求补充材料</p>
                <Label className="text-xs">要求客户补充材料</Label>
                <Textarea
                  placeholder="说明需补充的文案、图片或域名信息"
                  value={needMaterialMsg}
                  onChange={(e) => setNeedMaterialMsg(e.target.value)}
                />
                <Button size="sm" variant="outline" disabled={busy} onClick={() => void requestMaterial()}>
                  通知补充材料
                </Button>
              </div>

              <div className="space-y-2 rounded-md border p-3">
                <p className="text-sm font-medium">状态变更（Update）- 标记失败</p>
                <Label className="text-xs">部署失败</Label>
                <Input
                  placeholder="失败原因"
                  value={failReason}
                  onChange={(e) => setFailReason(e.target.value)}
                />
                <Button
                  size="sm"
                  variant="destructive"
                  disabled={busy}
                  onClick={() => void submitDeployFail()}
                >
                  标记失败
                </Button>
              </div>

              <Link
                to={`/publisher/website-orders/${selected.id}`}
                className="text-sm text-primary hover:underline"
              >
                以发布端视角查看 ›
              </Link>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
