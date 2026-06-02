import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ExternalLink, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { StatusBadge } from '@/components/geo/status-badge'
import { freeArticleApi } from '@/api/free-article-api'
import { trackEvent } from '@/lib/analytics'
import type { FreeArticleBundle, PlatformAccount, TaskStatus } from '@/types'

export default function MiniappArticleShowPage() {
  const { taskId = '' } = useParams()
  const [bundle, setBundle] = useState<FreeArticleBundle | null>(null)
  const [accounts, setAccounts] = useState<PlatformAccount[]>([])
  const [boundAccountId, setBoundAccountId] = useState('')
  const [busy, setBusy] = useState(false)
  const generatedTracked = useRef(false)

  const load = useCallback(async () => {
    const data = await freeArticleApi.get(taskId)
    setBundle(data)
    setBoundAccountId(data.article.boundAccountId ?? '')
    if (
      !generatedTracked.current &&
      data.task.status === 'pending_confirm' &&
      data.article.articleTitle
    ) {
      generatedTracked.current = true
    }
  }, [taskId])

  useEffect(() => {
    void Promise.all([
      load(),
      freeArticleApi.listAccounts().then(setAccounts).catch(() => []),
    ])
  }, [load])

  useEffect(() => {
    if (bundle?.task.status !== 'generating') return
    const t = window.setInterval(() => void load(), 2500)
    return () => clearInterval(t)
  }, [bundle?.task.status, load])

  const confirm = async () => {
    if (!boundAccountId) {
      alert('请选择绑定账号')
      return
    }
    setBusy(true)
    try {
      await freeArticleApi.confirm(taskId, { boundAccountId })
      trackEvent('article_confirm', { task_id: taskId })
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : '确认失败')
    } finally {
      setBusy(false)
    }
  }

  const createHermes = async () => {
    setBusy(true)
    try {
      await freeArticleApi.createHermesJob(taskId)
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : '创建失败')
    } finally {
      setBusy(false)
    }
  }

  if (!bundle) return <p className="text-muted-foreground">加载中…</p>

  const { task, article, hermesJobs } = bundle
  const status = task.status as TaskStatus

  return (
    <div className="space-y-4">
      <Link to="/miniapp/articles" className="text-sm text-muted-foreground hover:text-primary">
        ‹ 返回
      </Link>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">文章详情</h2>
        <StatusBadge status={status} role="publisher" />
      </div>

      {status === 'generating' && (
        <Card className="border-blue-200 bg-blue-50/40">
          <CardContent className="flex items-center gap-2 p-3 text-sm">
            <RefreshCw className="h-4 w-4 animate-spin" />
            AI 生成中…
          </CardContent>
        </Card>
      )}

      {article.articleBody && status !== 'generating' && (
        <Card>
          <CardContent className="space-y-2 p-3">
            <p className="font-medium">{article.articleTitle}</p>
            <p className="max-h-48 overflow-y-auto whitespace-pre-wrap text-xs text-muted-foreground">
              {article.articleBody.slice(0, 800)}
              {article.articleBody.length > 800 ? '…' : ''}
            </p>
          </CardContent>
        </Card>
      )}

      {status === 'pending_confirm' && (
        <Card>
          <CardContent className="space-y-3 p-3">
            <div className="space-y-1">
              <Label className="text-xs">绑定账号</Label>
              <Select value={boundAccountId} onValueChange={setBoundAccountId}>
                <SelectTrigger>
                  <SelectValue placeholder="选择账号" />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.accountName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button className="w-full" disabled={busy} onClick={() => void confirm()}>
              确认文章与发布时间
            </Button>
          </CardContent>
        </Card>
      )}

      {status === 'confirmed' && (
        <Button className="w-full" disabled={busy} onClick={() => void createHermes()}>
          创建 Hermes 发布任务
        </Button>
      )}

      {hermesJobs.length > 0 && (
        <Card>
          <CardContent className="space-y-2 p-3">
            <p className="text-sm font-medium">Hermes 发布状态</p>
            {hermesJobs.map((job) => (
              <div key={job.id} className="rounded border p-2 text-xs">
                <p>{job.status === 'success' ? '发布成功' : job.status === 'failed' ? '发布失败' : '等待执行'}</p>
                {job.publishedUrl && (
                  <a href={job.publishedUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary">
                    查看链接 <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {job.screenshotUrl && (
                  <img src={job.screenshotUrl} alt="截图" className="mt-2 max-h-32 rounded border" />
                )}
                {job.errorMessage && <p className="text-destructive">{job.errorMessage}</p>}
              </div>
            ))}
            <p className="text-[11px] text-muted-foreground">由 Hermes 本地客户端执行，小程序不直接发布</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
