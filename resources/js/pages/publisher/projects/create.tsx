import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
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
import { useMvpData } from '@/contexts/mvp-data-context'
import { demoApi } from '@/api/demo-actions'
import { trackEvent } from '@/lib/analytics'
import { useMockDb } from '@/contexts/mock-db-context'

export default function PublisherProjectCreatePage() {
  const { activeBrands } = useMvpData()
  const { refetch } = useMockDb()
  const navigate = useNavigate()
  const [brandId, setBrandId] = useState(activeBrands[0]?.id ?? 'b1')
  const [name, setName] = useState('')
  const [startDate, setStartDate] = useState('2026-06-01')
  const [endDate, setEndDate] = useState('2026-06-30')
  const [budget, setBudget] = useState('5000')

  const save = async () => {
    if (!name.trim()) {
      alert('请填写项目名称')
      return
    }
    try {
      const project = await demoApi.createProject({
        name,
        brandId,
        startDate,
        endDate,
        totalBudget: Number(budget) || 0,
      })
      trackEvent('project_create', { project_id: project.id })
      await refetch()
      navigate(`/publisher/projects/${project.id}`)
    } catch (e) {
      alert(e instanceof Error ? e.message : '创建失败')
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link to="/publisher/projects" className="text-sm text-muted-foreground hover:text-primary">
          ‹ 返回项目列表
        </Link>
        <h1 className="mt-2 text-2xl font-bold">创建项目</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>项目信息</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>关联品牌 *</Label>
            <Select value={brandId} onValueChange={setBrandId}>
              <SelectTrigger>
                <SelectValue placeholder="选择品牌" />
              </SelectTrigger>
              <SelectContent>
                {activeBrands.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="name">项目名称</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="start">开始日期</Label>
              <Input id="start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end">结束日期</Label>
              <Input id="end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="budget">总预算（元）</Label>
            <Input id="budget" type="number" value={budget} onChange={(e) => setBudget(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="goals">投放目标</Label>
            <Textarea id="goals" placeholder="提升本地 GEO 可见度、获取咨询…" />
          </div>
          <Button onClick={() => void save()}>保存并进入工作台</Button>
        </CardContent>
      </Card>
    </div>
  )
}
