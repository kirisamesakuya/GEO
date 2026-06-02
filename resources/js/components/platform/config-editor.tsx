import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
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
  MVP_TASK_TYPES,
  type ConfigDraft,
} from '@/lib/platform-config-forms'

export function ConfigEditorFields({
  draft,
  onChange,
}: {
  draft: ConfigDraft
  onChange: (draft: ConfigDraft) => void
}) {
  switch (draft.category) {
    case 'task_category':
      return (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>品类名称</Label>
            <Input
              value={draft.data.name}
              onChange={(e) =>
                onChange({
                  category: 'task_category',
                  data: { ...draft.data, name: e.target.value },
                })
              }
              placeholder="如：软广、问答任务"
            />
          </div>
          <div className="space-y-2">
            <Label>类型编码</Label>
            <Select
              value={draft.data.code}
              onValueChange={(code) => {
                const preset = MVP_TASK_TYPES.find((t) => t.value === code)
                onChange({
                  category: 'task_category',
                  data: {
                    name: draft.data.name || preset?.label || '',
                    code,
                  },
                })
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="选择任务类型" />
              </SelectTrigger>
              <SelectContent>
                {MVP_TASK_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}（{t.value}）
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              与发布端创建任务时的类型一致，选定后自动建议品类名称
            </p>
          </div>
        </div>
      )

    case 'industry':
      return (
        <div className="space-y-2">
          <Label>行业名称</Label>
          <Input
            value={draft.data.name}
            onChange={(e) =>
              onChange({ category: 'industry', data: { name: e.target.value } })
            }
            placeholder="如：医美/口腔、教育"
          />
          <p className="text-xs text-muted-foreground">
            用于品牌、项目与任务大厅的行业筛选
          </p>
        </div>
      )

    case 'acceptance_default':
      return (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>模板名称</Label>
            <Input
              value={draft.data.name}
              onChange={(e) =>
                onChange({
                  category: 'acceptance_default',
                  data: { ...draft.data, name: e.target.value },
                })
              }
              placeholder="如：软文通用验收"
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>验收标准条目</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  onChange({
                    category: 'acceptance_default',
                    data: { ...draft.data, criteria: [...draft.data.criteria, ''] },
                  })
                }
              >
                <Plus className="mr-1 h-3 w-3" />
                添加一条
              </Button>
            </div>
            <div className="space-y-2">
              {draft.data.criteria.map((line, i) => (
                <div key={i} className="flex gap-2">
                  <Input
                    value={line}
                    placeholder={`验收要求 ${i + 1}`}
                    onChange={(e) => {
                      const criteria = [...draft.data.criteria]
                      criteria[i] = e.target.value
                      onChange({
                        category: 'acceptance_default',
                        data: { ...draft.data, criteria },
                      })
                    }}
                  />
                  {draft.data.criteria.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="删除条目"
                      onClick={() => {
                        const criteria = draft.data.criteria.filter((_, j) => j !== i)
                        onChange({
                          category: 'acceptance_default',
                          data: {
                            ...draft.data,
                            criteria: criteria.length ? criteria : [''],
                          },
                        })
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )

    case 'sensitive_rule':
      return (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <Label>规则名称</Label>
            <Input
              value={draft.data.name}
              onChange={(e) =>
                onChange({
                  category: 'sensitive_rule',
                  data: { ...draft.data, name: e.target.value },
                })
              }
              placeholder="如：禁止疗效承诺"
            />
          </div>
          <div className="space-y-2">
            <Label>匹配方式</Label>
            <Select
              value={draft.data.ruleType}
              onValueChange={(ruleType: 'keyword' | 'regex') =>
                onChange({
                  category: 'sensitive_rule',
                  data: { ...draft.data, ruleType },
                })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="keyword">关键词（竖线分隔多个）</SelectItem>
                <SelectItem value="regex">正则表达式</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>
              {draft.data.ruleType === 'regex' ? '正则表达式' : '禁用关键词'}
            </Label>
            <Textarea
              value={draft.data.pattern}
              onChange={(e) =>
                onChange({
                  category: 'sensitive_rule',
                  data: { ...draft.data, pattern: e.target.value },
                })
              }
              placeholder={
                draft.data.ruleType === 'regex'
                  ? '例如：根治|100%有效|保证治愈'
                  : '例如：根治、100%有效、保证治愈（多个用 | 连接）'
              }
              rows={2}
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>说明（选填）</Label>
            <Input
              value={draft.data.note}
              onChange={(e) =>
                onChange({
                  category: 'sensitive_rule',
                  data: { ...draft.data, note: e.target.value },
                })
              }
              placeholder="运营备注，不对商家展示"
            />
          </div>
        </div>
      )
  }
}
