import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { MVP_TASK_TYPES, PRICING_MODES, taskTypeLabel } from '@/lib/task-types'
import type { AiPlanDraft, PricingMode, TaskType } from '@/types'

export type AiPlanTaskDraft = AiPlanDraft['tasks'][number]

export function AiPlanTaskEditDialog({
  task,
  open,
  onOpenChange,
  onSave,
}: {
  task: AiPlanTaskDraft | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (updated: AiPlanTaskDraft) => void | Promise<void>
}) {
  const [date, setDate] = useState('')
  const [type, setType] = useState<TaskType>('soft_ad')
  const [title, setTitle] = useState('')
  const [budget, setBudget] = useState('500')
  const [pricingMode, setPricingMode] = useState<PricingMode>('fixed')
  const [acceptHint, setAcceptHint] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!task || !open) return
    setDate(task.date)
    setType(task.type)
    setTitle(task.title)
    setBudget(String(task.budget))
    setPricingMode(task.pricingMode)
    setAcceptHint(task.acceptHint)
  }, [task, open])

  const handleSave = async () => {
    if (!task) return
    if (!title.trim()) {
      alert('请填写任务标题')
      return
    }
    const amount = Number(budget)
    if (!Number.isFinite(amount) || amount < 0) {
      alert('请填写有效预算')
      return
    }
    if (!date.trim()) {
      alert('请填写计划日期')
      return
    }
    setSaving(true)
    try {
      await onSave({
        date,
        type,
        typeLabel: taskTypeLabel(type),
        title: title.trim(),
        budget: amount,
        pricingMode,
        acceptHint: acceptHint.trim() || '内容创作者',
      })
      onOpenChange(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>编辑任务草稿</DialogTitle>
          <DialogDescription>修改后将更新本投放计划，确认采纳时按最新内容创建任务。</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label htmlFor="plan-date">计划日期</Label>
            <Input
              id="plan-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label>任务类型</Label>
            <Select value={type} onValueChange={(v) => setType(v as TaskType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MVP_TASK_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="plan-title">标题</Label>
            <Input id="plan-title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="plan-budget">预算（元）</Label>
              <Input
                id="plan-budget"
                type="number"
                min={0}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label>定价方式</Label>
              <Select
                value={pricingMode}
                onValueChange={(v) => setPricingMode(v as PricingMode)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRICING_MODES.filter((m) => m.value !== 'free').map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="plan-hint">接单范围</Label>
            <Input
              id="plan-hint"
              value={acceptHint}
              onChange={(e) => setAcceptHint(e.target.value)}
              placeholder="如：医美媒体、内容创作者"
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button type="button" disabled={saving} onClick={() => void handleSave()}>
            {saving ? '保存中…' : '保存'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
