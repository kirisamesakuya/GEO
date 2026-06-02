import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { geoReportApi } from '@/api/geo-report-api'
import { trackEvent } from '@/lib/analytics'
import type { GeoReportBranding, GeoReportBrandingLog, GeoReportDownloadRecord } from '@/types'

type BrandingForm = {
  name: string
  logoUrl: string
  contactInfo: string
  footerText: string
  watermarkText: string
  isDefault: boolean
}

const emptyForm = (): BrandingForm => ({
  name: '',
  logoUrl: '',
  contactInfo: '',
  footerText: '',
  watermarkText: '',
  isDefault: false,
})

export default function PlatformGeoReportBrandingPage() {
  const [items, setItems] = useState<GeoReportBranding[]>([])
  const [logs, setLogs] = useState<GeoReportBrandingLog[]>([])
  const [downloads, setDownloads] = useState<GeoReportDownloadRecord[]>([])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string>('')
  const [form, setForm] = useState<BrandingForm>(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [list, logList, dlList] = await Promise.all([
        geoReportApi.listBrandingAll(),
        geoReportApi.brandingLogs(),
        geoReportApi.downloadLogs(),
      ])
      setItems(list)
      setLogs(logList)
      setDownloads(dlList)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const openEdit = (item: GeoReportBranding) => {
    setEditingId(item.id)
    setForm({
      name: item.name,
      logoUrl: item.logoUrl ?? '',
      contactInfo: item.contactInfo ?? '',
      footerText: item.footerText ?? '',
      watermarkText: item.watermarkText ?? '',
      isDefault: item.isDefault,
    })
    setDialogOpen(true)
  }

  const save = async () => {
    if (!editingId) {
      alert('请先选择需要编辑的标识')
      return
    }
    if (!form.name.trim()) {
      alert('请填写标识名称')
      return
    }
    setSaving(true)
    try {
      const body = {
        name: form.name.trim(),
        logoUrl: form.logoUrl.trim() || undefined,
        contactInfo: form.contactInfo.trim() || undefined,
        footerText: form.footerText.trim() || undefined,
        watermarkText: form.watermarkText.trim() || undefined,
        isDefault: form.isDefault,
      }
      await geoReportApi.updateBranding(editingId, body)
      trackEvent('admin_report_branding_update', { branding_id: editingId })
      setDialogOpen(false)
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }

  const toggleStatus = async (item: GeoReportBranding) => {
    await geoReportApi.updateBranding(item.id, {
      status: item.status === 'active' ? 'disabled' : 'active',
    })
    await load()
  }

  if (loading) return <p className="text-muted-foreground">加载报告标识配置…</p>

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">GEO 报告标识</h1>
          <p className="text-muted-foreground">
            由商家前台创建标识；平台端仅查看并按需调整
          </p>
        </div>
      </div>

      <Tabs defaultValue="branding">
        <TabsList>
          <TabsTrigger value="branding">标识配置</TabsTrigger>
          <TabsTrigger value="downloads">下载记录</TabsTrigger>
          <TabsTrigger value="logs">变更日志</TabsTrigger>
        </TabsList>

        <TabsContent value="branding" className="mt-4">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>名称</TableHead>
                    <TableHead>联系方式</TableHead>
                    <TableHead>页脚</TableHead>
                    <TableHead>水印</TableHead>
                    <TableHead>默认</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead>操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell className="max-w-[160px] truncate text-sm">
                        {item.contactInfo ?? '—'}
                      </TableCell>
                      <TableCell className="max-w-[160px] truncate text-sm">
                        {item.footerText ?? '—'}
                      </TableCell>
                      <TableCell>{item.watermarkText ?? '—'}</TableCell>
                      <TableCell>
                        {item.isDefault ? <Badge variant="success">默认</Badge> : '—'}
                      </TableCell>
                      <TableCell>
                        <Badge variant={item.status === 'active' ? 'secondary' : 'outline'}>
                          {item.status === 'active' ? '启用' : '停用'}
                        </Badge>
                      </TableCell>
                      <TableCell className="space-x-2">
                        <Button variant="link" size="sm" onClick={() => openEdit(item)}>
                          编辑
                        </Button>
                        {!item.isDefault && (
                          <Button variant="ghost" size="sm" onClick={() => void toggleStatus(item)}>
                            {item.status === 'active' ? '停用' : '启用'}
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="downloads" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">下载记录（{downloads.length}）</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>分析 ID</TableHead>
                    <TableHead>品牌</TableHead>
                    <TableHead>下载人</TableHead>
                    <TableHead>使用标识</TableHead>
                    <TableHead>时间</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {downloads.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground">
                        暂无下载记录
                      </TableCell>
                    </TableRow>
                  ) : (
                    downloads.map((d) => (
                      <TableRow key={d.id}>
                        <TableCell className="font-mono text-xs">{d.analysisId}</TableCell>
                        <TableCell>{d.brandName}</TableCell>
                        <TableCell>{d.userName}</TableCell>
                        <TableCell>
                          {(d.brandingSnapshot.name as string) ?? d.brandingId ?? '—'}
                        </TableCell>
                        <TableCell>{new Date(d.createdAt).toLocaleString('zh-CN')}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs" className="mt-4">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>标识</TableHead>
                    <TableHead>操作</TableHead>
                    <TableHead>操作人</TableHead>
                    <TableHead>说明</TableHead>
                    <TableHead>时间</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell>{log.brandingName ?? log.brandingId ?? '—'}</TableCell>
                      <TableCell>{log.action}</TableCell>
                      <TableCell>{log.operatorName ?? '—'}</TableCell>
                      <TableCell>{log.detail}</TableCell>
                      <TableCell>{new Date(log.createdAt).toLocaleString('zh-CN')}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>编辑报告标识</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>名称</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Logo URL（可选）</Label>
              <Input value={form.logoUrl} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>联系方式</Label>
              <Input
                value={form.contactInfo}
                onChange={(e) => setForm({ ...form, contactInfo: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>页脚文案</Label>
              <Input
                value={form.footerText}
                onChange={(e) => setForm({ ...form, footerText: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>水印文字</Label>
              <Input
                value={form.watermarkText}
                onChange={(e) => setForm({ ...form, watermarkText: e.target.value })}
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isDefault}
                onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
              />
              设为平台默认标识
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button disabled={saving} onClick={() => void save()}>
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
