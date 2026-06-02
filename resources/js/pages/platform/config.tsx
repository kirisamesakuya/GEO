import { useCallback, useEffect, useState } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { ConfigEditorFields } from '@/components/platform/config-editor'
import { platformApi } from '@/api/platform-api'
import {
  displayNameFromDraft,
  draftFromItem,
  emptyDraft,
  payloadFromDraft,
  payloadSummary,
  validateDraft,
  type ConfigDraft,
} from '@/lib/platform-config-forms'
import type { ConfigChangeLog, PlatformConfigCategory, PlatformConfigItem } from '@/types'

const CATEGORIES: Array<{ key: PlatformConfigCategory; label: string; hint: string }> = [
  {
    key: 'task_category',
    label: '任务品类',
    hint: '配置发布端可选的任务类型，与系统编码一一对应',
  },
  {
    key: 'industry',
    label: '行业分类',
    hint: '用于品牌、项目与任务筛选的行业标签',
  },
  {
    key: 'acceptance_default',
    label: '默认验收标准',
    hint: '创建任务时可一键套用的验收条目模板',
  },
  {
    key: 'sensitive_rule',
    label: '敏感词/禁投',
    hint: '内容审核与任务描述校验使用的禁用规则',
  },
]

export default function PlatformConfigPage() {
  const [tab, setTab] = useState<PlatformConfigCategory>('task_category')
  const [items, setItems] = useState<PlatformConfigItem[]>([])
  const [logs, setLogs] = useState<ConfigChangeLog[]>([])
  const [draft, setDraft] = useState<ConfigDraft>(() => emptyDraft('task_category'))
  const [editingId, setEditingId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const activeCategory = CATEGORIES.find((c) => c.key === tab)!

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

  const closeDialog = () => {
    setDialogOpen(false)
    setEditingId(null)
    setDraft(emptyDraft(tab))
  }

  const openCreate = () => {
    setEditingId(null)
    setDraft(emptyDraft(tab))
    setDialogOpen(true)
  }

  const openEdit = (item: PlatformConfigItem) => {
    setEditingId(item.id)
    setDraft(draftFromItem(item))
    setDialogOpen(true)
  }

  const save = async () => {
    const err = validateDraft(draft)
    if (err) {
      alert(err)
      return
    }
    const name =
      draft.category === 'industry'
        ? (draft.data as { name: string }).name.trim()
        : displayNameFromDraft(draft)
    const payload = payloadFromDraft(draft)

    setSaving(true)
    try {
      if (editingId) {
        await platformApi.updateConfig(editingId, { name, payload })
      } else {
        await platformApi.createConfig({ category: tab, name, payload })
      }
      closeDialog()
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }

  const toggle = async (item: PlatformConfigItem) => {
    const next = item.status === 'active' ? 'disabled' : 'active'
    if (next === 'disabled' && item.refCount > 0) {
      alert('已被引用，只能停用不能删除')
    }
    await platformApi.updateConfig(item.id, { status: next })
    if (editingId === item.id) closeDialog()
    await load()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">基础配置</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          通过表单维护平台规则；被引用的配置项仅可停用，变更自动记入日志
        </p>
      </div>

      <Tabs
        value={tab}
        onValueChange={(v) => {
          setTab(v as PlatformConfigCategory)
          closeDialog()
        }}
      >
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
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-base">{c.label}列表</CardTitle>
                <Button type="button" size="sm" onClick={openCreate}>
                  <Plus className="mr-1 h-4 w-4" />
                  新增{c.label}
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                {loading ? (
                  <p className="p-4 text-sm text-muted-foreground">加载中…</p>
                ) : items.length === 0 ? (
                  <p className="p-4 text-sm text-muted-foreground">
                    暂无配置，点击「新增{c.label}」添加
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>名称</TableHead>
                        <TableHead>配置详情</TableHead>
                        <TableHead>引用数</TableHead>
                        <TableHead>状态</TableHead>
                        <TableHead className="text-right">操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">{item.name}</TableCell>
                          <TableCell className="max-w-md text-sm text-muted-foreground">
                            {payloadSummary(item)}
                          </TableCell>
                          <TableCell>{item.refCount}</TableCell>
                          <TableCell>
                            <Badge variant={item.status === 'active' ? 'success' : 'secondary'}>
                              {item.status === 'active' ? '启用' : '停用'}
                            </Badge>
                          </TableCell>
                          <TableCell className="space-x-1 text-right">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openEdit(item)}
                            >
                              <Pencil className="mr-1 h-3 w-3" />
                              编辑
                            </Button>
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

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!open) closeDialog()
          else setDialogOpen(true)
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editingId ? `编辑${activeCategory.label}` : `新增${activeCategory.label}`}
            </DialogTitle>
            <DialogDescription>{activeCategory.hint}</DialogDescription>
          </DialogHeader>
          <ConfigEditorFields draft={draft} onChange={setDraft} />
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={closeDialog}>
              取消
            </Button>
            <Button type="button" disabled={saving} onClick={() => void save()}>
              {saving ? '保存中…' : editingId ? '保存修改' : '确认新增'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
                <span className="ml-2 text-xs text-muted-foreground">
                  {new Date(log.createdAt).toLocaleString('zh-CN')}
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  )
}
