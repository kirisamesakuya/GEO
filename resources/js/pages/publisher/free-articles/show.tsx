import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ExternalLink, RefreshCw } from 'lucide-react'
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
import { StatusBadge } from '@/components/geo/status-badge'
import { freeArticleApi } from '@/api/free-article-api'
import { trackEvent } from '@/lib/analytics'
import { platformLabel } from '@/lib/publish-platforms'
import type { FreeArticleBundle, PlatformAccount, TaskStatus } from '@/types'

const POLL_MS = 2500

export default function FreeArticleShowPage() {
  const { taskId = '' } = useParams()
  const [bundle, setBundle] = useState<FreeArticleBundle | null>(null)
  const [accounts, setAccounts] = useState<PlatformAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [articleTitle, setArticleTitle] = useState('')
  const [articleBody, setArticleBody] = useState('')
  const [boundAccountId, setBoundAccountId] = useState('')
  const generatedTracked = useRef(false)

  const load = useCallback(async () => {
    if (!taskId) return
    const data = await freeArticleApi.get(taskId)
    setBundle(data)
    setArticleTitle(data.article.articleTitle ?? '')
    setArticleBody(data.article.articleBody ?? '')
    setBoundAccountId(data.article.boundAccountId ?? '')
    if (
      !generatedTracked.current &&
      data.task.status === 'pending_confirm' &&
      data.article.articleTitle
    ) {
      generatedTracked.current = true
      trackEvent('article_generate_success', { task_id: taskId, brand_id: data.task.brandId })
    }
  }, [taskId])

  useEffect(() => {
    setLoading(true)
    void Promise.all([
      load().finally(() => setLoading(false)),
      freeArticleApi.listAccounts().then(setAccounts).catch(() => []),
    ])
  }, [load])

  useEffect(() => {
    if (!bundle || bundle.task.status !== 'generating') return
    const timer = window.setInterval(() => {
      void load()
    }, POLL_MS)
    return () => window.clearInterval(timer)
  }, [bundle?.task.status, load])

  const saveDraft = async () => {
    if (!taskId) return
    setBusy(true)
    try {
      const data = await freeArticleApi.update(taskId, { articleTitle, articleBody })
      setBundle(data)
    } catch (e) {
      alert(e instanceof Error ? e.message : '保存失败')
    } finally {
      setBusy(false)
    }
  }

  const regenerate = async () => {
    if (!taskId || !confirm('重新生成将覆盖当前正文，是否继续？')) return
    setBusy(true)
    try {
      const data = await freeArticleApi.regenerate(taskId)
      setBundle(data)
    } catch (e) {
      alert(e instanceof Error ? e.message : '重新生成失败')
    } finally {
      setBusy(false)
    }
  }

  const confirmArticle = async () => {
    if (!taskId || !boundAccountId) {
      alert('请选择绑定账号')
      return
    }
    setBusy(true)
    try {
      await saveDraft()
      const data = await freeArticleApi.confirm(taskId, { boundAccountId })
      setBundle(data)
      trackEvent('article_confirm', { task_id: taskId, brand_id: data.task.brandId })
    } catch (e) {
      alert(e instanceof Error ? e.message : '确认失败')
    } finally {
      setBusy(false)
    }
  }

  const createHermesJob = async () => {
    if (!taskId) return
    setBusy(true)
    try {
      await freeArticleApi.createHermesJob(taskId)
      trackEvent('hermes_publish_task_create', { task_id: taskId })
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : '创建发布任务失败')
    } finally {
      setBusy(false)
    }
  }

  const retryPublish = async () => {
    const lastJob = bundle?.hermesJobs[0]
    if (!lastJob) return
    setBusy(true)
    try {
      await freeArticleApi.createHermesJob(taskId)
      trackEvent('hermes_publish_task_create', { task_id: taskId })
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : '重试失败')
    } finally {
      setBusy(false)
    }
  }

  const accept = async () => {
    if (!taskId) return
    setBusy(true)
    try {
      const data = await freeArticleApi.accept(taskId)
      setBundle(data)
      trackEvent('task_accept', { task_id: taskId, brand_id: data.task.brandId })
    } catch (e) {
      alert(e instanceof Error ? e.message : '验收失败')
    } finally {
      setBusy(false)
    }
  }

  if (loading && !bundle) {
    return <p className="text-muted-foreground">加载免费文章任务…</p>
  }
  if (!bundle) {
    return <p>任务不存在</p>
  }

  const { task, article, hermesJobs } = bundle
  const status = task.status as TaskStatus
  const latestJob = hermesJobs[0]
  const canEdit = ['pending_confirm', 'publish_failed'].includes(status)
  const canConfirm = status === 'pending_confirm'
  const canCreateHermes = status === 'confirmed' || status === 'publish_failed'
  const canAccept = status === 'published'

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link to="/publisher/tasks" className="text-sm text-muted-foreground hover:text-primary">
        ‹ 返回任务列表
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">免费文章</h1>
          <p className="text-muted-foreground">
            {task.brandName} · {platformLabel(article.publishPlatform)}
          </p>
        </div>
        <StatusBadge status={status} role="publisher" />
      </div>

      {status === 'generating' && (
        <Card className="border-blue-200 bg-blue-50/40">
          <CardContent className="flex items-center gap-3 pt-6">
            <RefreshCw className="h-5 w-5 animate-spin text-primary" />
            <p className="text-sm">AI 正在生成文章草稿，请稍候…</p>
          </CardContent>
        </Card>
      )}

      {status === 'failed' && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="pt-6">
            <p className="text-sm text-destructive">生成失败：{article.generateError ?? '未知错误'}</p>
            <Button className="mt-3" variant="outline" disabled={busy} onClick={() => void regenerate()}>
              重新生成
            </Button>
          </CardContent>
        </Card>
      )}

      {(canEdit || article.articleBody) && status !== 'generating' && status !== 'failed' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">文章预览</CardTitle>
            {canEdit && (
              <Button variant="ghost" size="sm" disabled={busy} onClick={() => void regenerate()}>
                重新生成
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">标题</Label>
              <Input
                id="title"
                value={articleTitle}
                onChange={(e) => setArticleTitle(e.target.value)}
                readOnly={!canEdit}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="body">正文（Markdown）</Label>
              <Textarea
                id="body"
                className="min-h-[280px] font-mono text-sm"
                value={articleBody}
                onChange={(e) => setArticleBody(e.target.value)}
                readOnly={!canEdit}
              />
            </div>
            {canEdit && (
              <Button variant="outline" disabled={busy} onClick={() => void saveDraft()}>
                保存修改
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {canConfirm && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">确认发布设置</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>发布平台</Label>
              <p className="text-sm">{platformLabel(article.publishPlatform)}</p>
            </div>
            <div className="space-y-2">
              <Label>绑定账号</Label>
              <Select value={boundAccountId} onValueChange={setBoundAccountId}>
                <SelectTrigger>
                  <SelectValue placeholder="选择账号" />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.accountName} ({platformLabel(a.platform)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground">
              确认后才会创建 Hermes 发布任务；未确认前不会自动发布
            </p>
            <Button disabled={busy || !boundAccountId} onClick={() => void confirmArticle()}>
              确认文章与发布设置
            </Button>
          </CardContent>
        </Card>
      )}

      {canCreateHermes && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Hermes 发布</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              账号：{article.boundAccountName ?? '—'} ·{' '}
              {article.publishMode === 'immediate' ? '立即发布' : `定时 ${article.publishAt?.slice(0, 16) ?? '—'}`}
            </p>
            {status === 'publish_failed' ? (
              <Button disabled={busy} onClick={() => void retryPublish()}>
                重新发起发布
              </Button>
            ) : (
              <Button disabled={busy} onClick={() => void createHermesJob()}>
                创建 Hermes 发布任务
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {['hermes_pending', 'publishing', 'published', 'publish_failed', 'completed'].includes(status) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">发布状态</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {hermesJobs.length === 0 ? (
              <p className="text-sm text-muted-foreground">暂无 Hermes 执行记录</p>
            ) : (
              hermesJobs.map((job) => (
                <div key={job.id} className="rounded-lg border p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium">执行 #{job.id}</span>
                    <span className="text-xs text-muted-foreground">
                      {job.status === 'pending' && '等待 Hermes 客户端'}
                      {job.status === 'executing' && '发布中'}
                      {job.status === 'success' && '发布成功'}
                      {job.status === 'failed' && '发布失败'}
                    </span>
                  </div>
                  {job.publishedUrl && (
                    <a
                      href={job.publishedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                    >
                      {job.publishedUrl}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {job.screenshotUrl && (
                    <img
                      src={job.screenshotUrl}
                      alt="发布截图"
                      className="max-h-48 rounded-md border object-cover"
                    />
                  )}
                  {job.errorMessage && (
                    <p className="text-sm text-destructive">
                      {job.errorStage ? `[${job.errorStage}] ` : ''}
                      {job.errorMessage}
                    </p>
                  )}
                </div>
              ))
            )}
            {canAccept && latestJob?.status === 'success' && (
              <Button disabled={busy} onClick={() => void accept()}>
                验收通过
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
