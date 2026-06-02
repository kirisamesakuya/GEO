import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import { websiteOrderApi, type WebsiteOrder } from '@/api/website-order-api'
import {
  websiteOrderStatusLabel,
  websiteOrderStatusTone,
} from '@/lib/website-order-status'

const PAGE_TYPE_LABEL: Record<string, string> = {
  brand_site: '品牌官网',
  product: '产品页',
  landing: '落地页',
  campaign: '活动页',
}

const toneMap = {
  default: 'secondary' as const,
  warning: 'warning' as const,
  success: 'success' as const,
  danger: 'danger' as const,
  info: 'info' as const,
}

export default function PublisherWebsiteOrdersPage() {
  const [orders, setOrders] = useState<WebsiteOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    setLoading(true)
    void websiteOrderApi
      .list()
      .then(setOrders)
      .catch(() => setOrders([]))
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false
      if (!search.trim()) return true
      const q = search.toLowerCase()
      return (
        o.id.toLowerCase().includes(q) ||
        (o.brandName?.toLowerCase().includes(q) ?? false)
      )
    })
  }, [orders, statusFilter, search])

  const statusOptions = useMemo(() => {
    const set = new Set(orders.map((o) => o.status))
    return [
      { value: 'all', label: '全部状态' },
      ...Array.from(set).map((s) => ({ value: s, label: websiteOrderStatusLabel(s) })),
    ]
  }, [orders])

  if (loading) return <p className="text-muted-foreground">加载网站订单…</p>

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">网站技术订单</h1>
          <p className="text-muted-foreground">AI 网页预览与内部团队部署交付</p>
        </div>
        <Button asChild>
          <Link to="/publisher/website-orders/create">创建网站订单</Link>
        </Button>
      </div>

      <div className="flex flex-wrap gap-4">
        <div className="space-y-1">
          <Label className="text-xs">状态</Label>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statusOptions.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-[200px] flex-1 space-y-1">
          <Label className="text-xs">搜索</Label>
          <Input
            placeholder="订单 ID、品牌…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">全部（{filtered.length}）</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>品牌</TableHead>
                <TableHead>页面类型</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>更新</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    暂无网站订单
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-medium">{o.brandName ?? o.brandId}</TableCell>
                    <TableCell>{PAGE_TYPE_LABEL[o.pageType] ?? o.pageType}</TableCell>
                    <TableCell>
                      <Badge variant={toneMap[websiteOrderStatusTone(o.status)]}>
                        {websiteOrderStatusLabel(o.status)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {o.updatedAt.slice(0, 16).replace('T', ' ')}
                    </TableCell>
                    <TableCell>
                      <Link
                        to={`/publisher/website-orders/${o.id}`}
                        className="text-sm text-primary hover:underline"
                      >
                        查看
                      </Link>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
