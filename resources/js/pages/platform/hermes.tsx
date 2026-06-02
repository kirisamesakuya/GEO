import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import { hermesApi } from '@/api/free-article-api'
import { trackEvent } from '@/lib/analytics'
import { platformLabel } from '@/lib/publish-platforms'
import type { HermesClient, HermesPublishTask } from '@/types'

const STATUS_OPTIONS = [
  { value: 'all', label: '全部' },
  { value: 'pending', label: '待发布' },
  { value: 'executing', label: '执行中' },
  { value: 'success', label: '成功' },
  { value: 'failed', label: '失败' },
]

function jobStatusLabel(status: HermesPublishTask['status']) {
  switch (status) {
    case 'pending':
      return '待执行'
    case 'executing':
      return '执行中'
    case 'success':
      return '成功'
    case 'failed':
      return '失败'
  }
}

export default function PlatformHermesPage() {
  const [clients, setClients] = useState<HermesClient[]>([])
  const [jobs, setJobs] = useState<HermesPublishTask[]>([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [c, j] = await Promise.all([
        hermesApi.listClients(),
        hermesApi.listTasks(statusFilter),
      ])
      setClients(c)
      setJobs(j)
    } finally {
      setLoading(false)
    }
  }, [statusFilter])

  useEffect(() => {
    void load()
  }, [load])

  const kpis = useMemo(() => {
    return {
      pending: jobs.filter((j) => j.status === 'pending').length,
      failed: jobs.filter((j) => j.status === 'failed').length,
      online: clients.filter((c) => c.status === 'online').length,
    }
  }, [jobs, clients])

  const demoExecute = async (jobId: string, fail: boolean) => {
    setBusyId(jobId)
    try {
      await hermesApi.demoExecute(jobId, fail)
      trackEvent(fail ? 'hermes_publish_fail' : 'hermes_publish_success', { task_id: jobId })
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : '操作失败')
    } finally {
      setBusyId(null)
    }
  }

  const retry = async (jobId: string) => {
    setBusyId(jobId)
    try {
      await hermesApi.retry(jobId)
      trackEvent('hermes_publish_task_create', { task_id: jobId })
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : '重试失败')
    } finally {
      setBusyId(null)
    }
  }

  if (loading && jobs.length === 0) {
    return <p className="text-muted-foreground">加载 Hermes 监控…</p>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Hermes 发布监控</h1>
        <p className="text-muted-foreground">客户端在线状态、发布计划与执行结果</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">在线客户端</p>
            <p className="text-3xl font-bold">{kpis.online}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">待发布任务</p>
            <p className="text-3xl font-bold text-amber-600">{kpis.pending}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">发布失败</p>
            <p className="text-3xl font-bold text-destructive">{kpis.failed}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Hermes 客户端</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>机器名</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>最后在线</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground">
                    暂无客户端
                  </TableCell>
                </TableRow>
              ) : (
                clients.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.machineName}</TableCell>
                    <TableCell>
                      <Badge variant={c.status === 'online' ? 'success' : 'secondary'}>
                        {c.status === 'online' ? '在线' : '离线'}
                      </Badge>
                    </TableCell>
                    <TableCell>{c.lastSeenAt?.slice(0, 19).replace('T', ' ') ?? '—'}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-4">
        <div className="space-y-1">
          <Label className="text-xs">状态筛选</Label>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button variant="outline" size="sm" className="mt-5" onClick={() => void load()}>
          刷新
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">发布任务（{jobs.length}）</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>任务</TableHead>
                <TableHead>品牌</TableHead>
                <TableHead>平台/账号</TableHead>
                <TableHead>商家</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>结果</TableHead>
                <TableHead>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">
                    暂无 Hermes 任务
                  </TableCell>
                </TableRow>
              ) : (
                jobs.map((job) => (
                  <TableRow key={job.id}>
                    <TableCell>
                      <Link
                        to={`/publisher/free-articles/${job.taskId}`}
                        className="font-medium text-primary hover:underline"
                      >
                        {job.taskTitle ?? job.taskId}
                      </Link>
                    </TableCell>
                    <TableCell>{job.brandName ?? '—'}</TableCell>
                    <TableCell className="text-sm">
                      {platformLabel(job.platform ?? '')}
                      <br />
                      <span className="text-muted-foreground">{job.accountName}</span>
                    </TableCell>
                    <TableCell>{job.publisherName ?? '—'}</TableCell>
                    <TableCell>{jobStatusLabel(job.status)}</TableCell>
                    <TableCell className="max-w-[200px] truncate text-sm">
                      {job.publishedUrl ? (
                        <a href={job.publishedUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                          链接
                        </a>
                      ) : job.errorMessage ? (
                        <span className="text-destructive">{job.errorMessage}</span>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell className="space-x-1">
                      {job.status === 'pending' && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busyId === job.id}
                            onClick={() => void demoExecute(job.id, false)}
                          >
                            模拟成功
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={busyId === job.id}
                            onClick={() => void demoExecute(job.id, true)}
                          >
                            模拟失败
                          </Button>
                        </>
                      )}
                      {job.status === 'failed' && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === job.id}
                          onClick={() => void retry(job.id)}
                        >
                          重试
                        </Button>
                      )}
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
