import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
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
import { providerResourcesApi } from '@/api/platform-api'
import {
  mediaAttributeDesc,
  mediaAttributeLabel,
  PROVIDER_MEDIA_ATTRIBUTES,
} from '@/lib/provider-media-attributes'
import {
  defaultLogoForPlatform,
  groupedMediaPlatforms,
  mediaPlatformLabel,
} from '@/lib/provider-media-platforms'
import type { ProviderResource, ProviderResourceType } from '@/types'

export default function ProviderResourcesPage() {
  const [list, setList] = useState<ProviderResource[]>([])
  const [resourceType, setResourceType] = useState<ProviderResourceType>('media')
  const [mediaPlatform, setMediaPlatform] = useState('zhihu')
  const [mediaAttribute, setMediaAttribute] = useState('self_media')
  const [name, setName] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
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

  const onMediaPlatformChange = (platform: string) => {
    setMediaPlatform(platform)
    setLogoUrl(defaultLogoForPlatform(platform))
  }

  useEffect(() => {
    if (resourceType === 'media' && !logoUrl) {
      setLogoUrl(defaultLogoForPlatform(mediaPlatform))
    }
  }, [resourceType, mediaPlatform, logoUrl])

  const resetForm = () => {
    setResourceType('media')
    setMediaPlatform('zhihu')
    setMediaAttribute('self_media')
    setName('')
    setLogoUrl(defaultLogoForPlatform('zhihu'))
    setUrl('')
    setPriceRange('')
    setNote('')
  }

  const add = async () => {
    if (!name.trim()) {
      alert('请填写名称')
      return
    }
    if (resourceType === 'media' && !mediaPlatform) {
      alert('请选择媒体平台')
      return
    }
    if (resourceType === 'media' && !mediaAttribute) {
      alert('请选择媒体属性')
      return
    }
    await providerResourcesApi.create({
      resourceType,
      mediaPlatform: resourceType === 'media' ? mediaPlatform : undefined,
      mediaAttribute: resourceType === 'media' ? mediaAttribute : undefined,
      name: name.trim(),
      logoUrl: logoUrl.trim() || undefined,
      url: url.trim() || undefined,
      priceRange: priceRange.trim() || undefined,
      note: note.trim() || undefined,
    })
    resetForm()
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
            <Label>资源类型</Label>
            <Select
              value={resourceType}
              onValueChange={(v) => setResourceType(v as ProviderResourceType)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="media">媒体</SelectItem>
                <SelectItem value="other">其他</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {resourceType === 'media' && (
            <>
              <div className="space-y-2">
                <Label>媒体属性 *</Label>
                <Select value={mediaAttribute} onValueChange={setMediaAttribute}>
                  <SelectTrigger>
                    <SelectValue placeholder="官媒 / 协会 / 自媒体…" />
                  </SelectTrigger>
                  <SelectContent>
                    {PROVIDER_MEDIA_ATTRIBUTES.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {mediaAttributeDesc(mediaAttribute) && (
                  <p className="text-xs text-muted-foreground">{mediaAttributeDesc(mediaAttribute)}</p>
                )}
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>媒体平台 *</Label>
                <Select value={mediaPlatform} onValueChange={onMediaPlatformChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="选择发布平台" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[min(24rem,70vh)]">
                    {groupedMediaPlatforms().map((g) => (
                      <SelectGroup key={g.group}>
                        <SelectLabel>{g.label}</SelectLabel>
                        {g.items.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
          <div className="space-y-2">
            <Label>名称 *</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={resourceType === 'media' ? '例：知乎医疗号专栏' : '资源名称'}
            />
          </div>
          <div className="space-y-2">
            <Label>Logo（图片 URL）</Label>
            <div className="flex gap-2">
              {logoUrl.trim() ? (
                <img
                  src={logoUrl}
                  alt=""
                  className="h-10 w-10 shrink-0 rounded-md border object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none'
                  }}
                />
              ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border bg-muted text-xs text-muted-foreground">
                  无
                </div>
              )}
              <Input
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://…/logo.png"
                className="flex-1"
              />
            </div>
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
                  <TableHead className="w-12">Logo</TableHead>
                  <TableHead>类型</TableHead>
                  <TableHead>属性</TableHead>
                  <TableHead>名称</TableHead>
                  <TableHead>链接</TableHead>
                  <TableHead>价格</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                      暂无资源，请在上方添加
                    </TableCell>
                  </TableRow>
                ) : (
                  list.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>
                        {r.logoUrl ? (
                          <img
                            src={r.logoUrl}
                            alt=""
                            className="h-8 w-8 rounded border object-cover"
                          />
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {r.resourceType === 'media' ? (
                          <span className="text-sm">
                            媒体
                            <span className="block text-xs text-muted-foreground">
                              {mediaPlatformLabel(r.mediaPlatform)}
                            </span>
                          </span>
                        ) : (
                          '其他'
                        )}
                      </TableCell>
                      <TableCell className="text-sm">
                        {r.resourceType === 'media' ? mediaAttributeLabel(r.mediaAttribute) : '—'}
                      </TableCell>
                      <TableCell className="font-medium">{r.name}</TableCell>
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
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
