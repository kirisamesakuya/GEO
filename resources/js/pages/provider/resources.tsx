import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { providerResourcesApi } from '@/api/platform-api'
import type { ProviderResource } from '@/types'

export default function ProviderResourcesPage() {
  const [list, setList] = useState<ProviderResource[]>([])
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [priceRange, setPriceRange] = useState('')
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setList(await providerResourcesApi.list())
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const add = async () => {
    if (!name.trim()) {
      alert('请填写资源名称')
      return
    }
    await providerResourcesApi.create({ name, url, priceRange, note })
    setName('')
    setUrl('')
    setPriceRange('')
    setNote('')
    await load()
  }

  const toggle = async (r: ProviderResource) => {
    await providerResourcesApi.update(r.id, {
      status: r.status === 'active' ? 'disabled' : 'active',
    })
    await load()
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">资源管理</h1>
      <Card>
        <CardHeader>
          <CardTitle>添加资源</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>资源名称</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="知乎医疗号" />
          </div>
          <div className="space-y-2">
            <Label>链接</Label>
            <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" />
          </div>
          <div className="space-y-2">
            <Label>价格区间</Label>
            <Input
              value={priceRange}
              onChange={(e) => setPriceRange(e.target.value)}
              placeholder="¥300 - ¥2000"
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label>说明</Label>
            <Input value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <Button onClick={() => void add()}>添加资源</Button>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <p className="p-4 text-sm text-muted-foreground">加载中…</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>名称</TableHead>
                  <TableHead>链接</TableHead>
                  <TableHead>价格</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>{r.name}</TableCell>
                    <TableCell className="max-w-[200px] truncate text-xs">
                      {r.url ?? '—'}
                    </TableCell>
                    <TableCell>{r.priceRange ?? '—'}</TableCell>
                    <TableCell>
                      <Badge variant={r.status === 'active' ? 'success' : 'secondary'}>
                        {r.status === 'active' ? '启用' : '停用'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" onClick={() => void toggle(r)}>
                        {r.status === 'active' ? '停用' : '启用'}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
