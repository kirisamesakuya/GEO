import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { platformApi } from '@/api/platform-api'
import type { ConfigChangeLog, PlatformConfigCategory, PlatformConfigItem } from '@/types'

const CATEGORIES: Array<{ key: PlatformConfigCategory; label: string }> = [
  { key: 'task_category', label: '任务品类' },
  { key: 'industry', label: '行业分类' },
  { key: 'acceptance_default', label: '默认验收标准' },
  { key: 'sensitive_rule', label: '敏感词/禁投' },
]

export default function PlatformConfigPage() {
  const [tab, setTab] = useState<PlatformConfigCategory>('task_category')
  const [items, setItems] = useState<PlatformConfigItem[]>([])
  const [logs, setLogs] = useState<ConfigChangeLog[]>([])
  const [name, setName] = useState('')
  const [payloadText, setPayloadText] = useState('{}')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [list, logList] = await Promise.all([
        platformApi.listConfig(tab),
        platformApi.configLogs(),
      ])
      setItems(list)
      setLogs(logList)
    } finally {
      setLoading(false)
    }
  }, [tab])

  useEffect(() => {
    void load()
  }, [load])

  const create = async () => {
    if (!name.trim()) {
      alert('请填写名称')
      return
    }
    let payload: Record<string, unknown> = {}
    try {
      payload = JSON.parse(payloadText || '{}') as Record<string, unknown>
    } catch {
      alert('扩展字段须为合法 JSON')
      return
    }
    await platformApi.createConfig({ category: tab, name, payload })
    setName('')
    setPayloadText('{}')
    await load()
  }

  const toggle = async (item: PlatformConfigItem) => {
    const next = item.status === 'active' ? 'disabled' : 'active'
    if (next === 'disabled' && item.refCount > 0) {
      alert('已被引用，只能停用不能删除')
    }
    await platformApi.updateConfig(item.id, { status: next })
    await load()
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">基础配置</h1>
      <p className="text-sm text-muted-foreground">
        PRD §7.7：支持新增、查看、编辑、停用；被引用项不可物理删除；变更写入日志。
      </p>
      <Tabs value={tab} onValueChange={(v) => setTab(v as PlatformConfigCategory)}>
        <TabsList>
          {CATEGORIES.map((c) => (
            <TabsTrigger key={c.key} value={c.key}>
              {c.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {CATEGORIES.map((c) => (
          <TabsContent key={c.key} value={c.key} className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">新增{c.label}</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>名称</Label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>扩展 JSON（如 code、criteria、pattern）</Label>
                  <Input value={payloadText} onChange={(e) => setPayloadText(e.target.value)} />
                </div>
                <Button onClick={() => void create()}>新增</Button>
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
                        <TableHead>扩展</TableHead>
                        <TableHead>引用数</TableHead>
                        <TableHead>状态</TableHead>
                        <TableHead className="text-right">操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>{item.name}</TableCell>
                          <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                            {JSON.stringify(item.payload)}
                          </TableCell>
                          <TableCell>{item.refCount}</TableCell>
                          <TableCell>
                            <Badge variant={item.status === 'active' ? 'success' : 'secondary'}>
                              {item.status === 'active' ? '启用' : '停用'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => void toggle(item)}
                            >
                              {item.status === 'active' ? '停用' : '启用'}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">配置变更日志（最近 50 条）</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {logs.length === 0 ? (
            <p className="text-muted-foreground">暂无日志</p>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="rounded border px-3 py-2">
                <span className="font-medium">{log.action}</span> · {log.detail}
                <span className="ml-2 text-xs text-muted-foreground">{log.createdAt}</span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  )
}
