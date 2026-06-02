import { useCallback, useEffect, useMemo, useState } from 'react'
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
import { freeGeoArticleApi } from '@/api/free-geo-article-api'
import type { FreeGeoArticle } from '@/types'
import { platformLabel } from '@/lib/publish-platforms'
import { freeGeoStatusBadge } from '@/lib/free-geo-article-status'
import { useAuth } from '@/contexts/auth-context'
import { trackEvent } from '@/lib/analytics'

export default function PlatformFreeGeoArticlesIndexPage() {
  const { user } = useAuth()
  const [list, setList] = useState<FreeGeoArticle[]>([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('all')
  const [q, setQ] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await freeGeoArticleApi.list(status === 'all' ? undefined : { status })
      setList(data)
    } finally {
      setLoading(false)
    }
  }, [status])

  useEffect(() => {
    trackEvent('admin_free_geo_article_view', { user_id: user.id })
    void load()
  }, [load, user.id])

  useEffect(() => {
    // refresh when filter changes
    void load()
  }, [status])

  const filtered = useMemo(() => {
    if (!q.trim()) return list
    const s = q.toLowerCase()
    return list.filter((it) => {
      return (
        (it.latestTitle ?? '').toLowerCase().includes(s) ||
        (it.brandName ?? '').toLowerCase().includes(s) ||
        it.publishPlatform.toLowerCase().includes(s) ||
        it.articleType.toLowerCase().includes(s)
      )
    })
  }, [list, q])

  const statusOptions = useMemo(() => {
    const set = new Set<string>()
    list.forEach((i) => set.add(i.status))
    return ['all', ...Array.from(set)]
  }, [list])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">免费 GEO 文章记录</h1>
          <p className="text-sm text-muted-foreground">Boss 监管与查看（不参与写作生成）</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-4">
        <div className="space-y-1">
          <Label className="text-xs">状态</Label>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="全部状态" />
            </SelectTrigger>
            <SelectContent>
              {statusOptions.map((s) => (
                <SelectItem key={s} value={s}>
                  {s === 'all' ? '全部' : freeGeoStatusBadge(s).label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-[220px] flex-1 space-y-1">
          <Label className="text-xs">搜索</Label>
          <Input placeholder="标题、品牌、平台、类型" value={q} onChange={(e) => setQ(e.target.value)} />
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
                <TableHead>标题</TableHead>
                <TableHead>关联品牌</TableHead>
                <TableHead>发布平台</TableHead>
                <TableHead>文章类型</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>生成/编辑</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">
                    加载中…
                  </TableCell>
                </TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">
                    暂无记录
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((it) => (
                  <TableRow key={it.id}>
                    <TableCell className="font-medium">{it.latestTitle ?? '—'}</TableCell>
                    <TableCell>{it.brandName ?? '—'}</TableCell>
                    <TableCell>{platformLabel(it.publishPlatform)}</TableCell>
                    <TableCell>{it.articleType}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{freeGeoStatusBadge(it.status).label}</Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {(it.generatedAt ?? it.lastEditedAt ?? it.createdAt).slice(0, 16).replace('T', ' ')}
                    </TableCell>
                    <TableCell>
                      <Button asChild variant="link" className="h-auto p-0">
                        <Link to={`/platform/free-geo-articles/${it.id}`}>查看</Link>
                      </Button>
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

