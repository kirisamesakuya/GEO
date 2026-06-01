import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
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
import { MVP_TASK_TYPES, PRICING_MODES } from '@/lib/task-types'
import { demoApi } from '@/api/demo-actions'
import { trackEvent } from '@/lib/analytics'
import { useMockDb } from '@/contexts/mock-db-context'

export default function PublisherTaskCreatePage() {
  const [params] = useSearchParams()
  const projectId = params.get('projectId') ?? 'p1'
  const navigate = useNavigate()
  const { refetch } = useMockDb()
  const [type, setType] = useState('soft_ad')
  const [pricingMode, setPricingMode] = useState('fixed')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [budget, setBudget] = useState('500')
  const [dueDate, setDueDate] = useState('2026-06-10')
  const [criteria, setCriteria] = useState('发布链接可访问\n内容符合验收标准')

  const submit = async (publish: boolean) => {
    if (!title.trim() || !description.trim()) {
      alert('请填写标题和描述')
      return
    }
    try {
      const task = await demoApi.createTask({
        projectId,
        type,
        title,
        description,
        budget: Number(budget) || 0,
        pricingMode,
        dueDate,
        acceptanceCriteria: criteria.split('\n').filter(Boolean),
        publish,
      })
      if (publish) trackEvent('task_publish', { task_id: task.id, project_id: projectId })
      await refetch()
      navigate(`/publisher/projects/${projectId}`)
    } catch (e) {
      alert(e instanceof Error ? e.message : '保存失败')
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        to={`/publisher/projects/${projectId}`}
        className="text-sm text-muted-foreground hover:text-primary"
      >
        ‹ 返回工作台
      </Link>
      <h1 className="text-2xl font-bold">发布任务</h1>
      <Card>
        <CardHeader>
          <CardTitle>任务信息</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>任务类型</Label>
            <Select value={type} onValueChange={setType}>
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
          <div className="space-y-2">
            <Label htmlFor="title">标题</Label>
            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="desc">描述</Label>
            <Textarea id="desc" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>定价方式</Label>
              <Select value={pricingMode} onValueChange={setPricingMode}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRICING_MODES.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="budget">预算</Label>
              <Input id="budget" type="number" value={budget} onChange={(e) => setBudget(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="due">截止时间</Label>
            <Input id="due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="criteria">验收标准（每行一条）</Label>
            <Textarea id="criteria" value={criteria} onChange={(e) => setCriteria(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => void submit(false)}>
              保存草稿
            </Button>
            <Button onClick={() => void submit(true)}>发布到任务大厅</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
