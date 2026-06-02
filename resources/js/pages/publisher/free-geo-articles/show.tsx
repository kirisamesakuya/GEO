import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { RefreshCw, Download, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { freeGeoArticleApi } from '@/api/free-geo-article-api'
import type { FreeGeoArticleDetail } from '@/types'
import { trackEvent } from '@/lib/analytics'
import { freeGeoStatusBadge } from '@/lib/free-geo-article-status'
import { platformLabel } from '@/lib/publish-platforms'
import type { PlatformAccount } from '@/types'
import { freeGeoPublishStatusLabel } from '@/lib/free-geo-article-status'
import { freeArticleApi } from '@/api/free-article-api'
import { getApiUserId } from '@/api/client'

const POLL_MS = 2500

function downloadText(filename: string, text: string, mime: string) {
  const blob = new Blob([text], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export default function PublisherFreeGeoArticleShowPage() {
  const { articleId = '' } = useParams()
  const [detail, setDetail] = useState<FreeGeoArticleDetail | null>(null)
  const [busy, setBusy] = useState(false)
  const [editMode, setEditMode] = useState<'preview' | 'edit'>('preview')

  const [editTitle, setEditTitle] = useState('')
  const [editBody, setEditBody] = useState('')
  const [editSummary, setEditSummary] = useState('')
  const [editKeywordsText, setEditKeywordsText] = useState('')

  const [copyBusy, setCopyBusy] = useState(false)

  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [accounts, setAccounts] = useState<PlatformAccount[]>([])
  const [boundAccountId, setBoundAccountId] = useState('')
  const [publishAt, setPublishAt] = useState('')

  const generatedTracked = useRef(false)
  const failedTracked = useRef(false)

  const load = useCallback(async () => {
    if (!articleId) return
    const d = await freeGeoArticleApi.get(articleId)
    setDetail(d)
    if (
      !generatedTracked.current &&
      d.article.status === 'generated' &&
      d.latest &&
      d.latest.bodyMarkdown
    ) {
      generatedTracked.current = true
      trackEvent('free_geo_article_generate_success', {
        article_id: articleId,
        brand_id: d.article.brandId ?? '',
      })
    }

    if (!failedTracked.current && d.article.status === 'failed') {
      failedTracked.current = true
      trackEvent('free_geo_article_generate_fail', { article_id: articleId })
    }
  }, [articleId])

  useEffect(() => {
    trackEvent('free_geo_article_page_view', { article_id: articleId })
    void load().catch(() => setDetail(null))
  }, [articleId, load])

  useEffect(() => {
    if (!detail) return
    if (detail.article.status !== 'generating') return
    const t = window.setInterval(() => void load(), POLL_MS)
    return () => window.clearInterval(t)
  }, [detail?.article.status, load])

  useEffect(() => {
    if (!detail?.latest) return
    setEditTitle(detail.latest.title)
    setEditBody(detail.latest.bodyMarkdown)
    setEditSummary(detail.latest.summary)
    setEditKeywordsText(detail.latest.keywords.join(','))
  }, [detail?.latest?.id])

  const derived = useMemo(() => {
    if (!detail) return null
    const hermesStatus = detail.hermesTask?.status
    return {
      statusBadge: freeGeoStatusBadge(detail.article.status, hermesStatus),
      publishStatusLabel: freeGeoPublishStatusLabel(hermesStatus),
    }
  }, [detail])

  const latest = detail?.latest

  const previewTitle = editMode === 'edit' ? editTitle : latest?.title ?? ''
  const previewBody = editMode === 'edit' ? editBody : latest?.bodyMarkdown ?? ''

  const doGenerate = async () => {
    if (!articleId) return
    setBusy(true)
    try {
      trackEvent('free_geo_article_generate_start', { article_id: articleId })
      await freeGeoArticleApi.generate(articleId)
      generatedTracked.current = false
      failedTracked.current = false
      await load()
    } catch (e) {
      trackEvent('free_geo_article_generate_fail', { article_id: articleId })
      alert(e instanceof Error ? e.message : '生成失败')
    } finally {
      setBusy(false)
    }
  }

  const doSave = async () => {
    if (!articleId || !editTitle.trim() || !editBody.trim()) return
    setBusy(true)
    try {
      const keywords = editKeywordsText
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean)
      await freeGeoArticleApi.save(articleId, {
        title: editTitle.trim(),
        bodyMarkdown: editBody,
        summary: editSummary.trim() || undefined,
        keywords,
      })
      trackEvent('free_geo_article_save', { article_id: articleId })
      setEditMode('preview')
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : '保存失败')
    } finally {
      setBusy(false)
    }
  }

  const doCopy = async () => {
    if (!latest?.bodyMarkdown) return
    setCopyBusy(true)
    try {
      await navigator.clipboard.writeText(latest.bodyMarkdown)
      trackEvent('free_geo_article_copy', { article_id: articleId })
    } catch (e) {
      alert(e instanceof Error ? e.message : '复制失败')
    } finally {
      setCopyBusy(false)
    }
  }

  const doDownload = async (format: 'md' | 'doc') => {
    if (!articleId) return
    setBusy(true)
    try {
      // direct fetch because api client assumes JSON
      const url = `/api/free-geo-articles/${articleId}/download?format=${format}`
      const uid = getApiUserId()
      const res = await fetch(url, {
        headers: uid ? { 'X-User-Id': uid } : {},
        credentials: 'include',
      })
      if (!res.ok) throw new Error('下载失败')
      const text = await res.text()
      if (format === 'md') {
        downloadText(`free-geo-article-${articleId}.md`, text, 'text/markdown;charset=utf-8')
      } else {
        downloadText(`free-geo-article-${articleId}.doc`, text, 'application/msword;charset=utf-8')
      }
      trackEvent('free_geo_article_download', { article_id: articleId })
    } catch (e) {
      alert(e instanceof Error ? e.message : '下载失败')
    } finally {
      setBusy(false)
    }
  }

  const openSchedule = async () => {
    if (!detail) return
    setScheduleOpen(true)
    setBoundAccountId('')
    setPublishAt(new Date(Date.now() + 15 * 60 * 1000).toISOString().slice(0, 16))
    try {
      const list = await freeArticleApi.listAccounts()
      const platform = detail.article.publishPlatform
      setAccounts(list.filter((a) => a.platform === platform))
    } catch {
      setAccounts([])
    }
  }

  const doSchedule = async () => {
    if (!articleId) return
    if (!boundAccountId) {
      alert('请选择绑定账号')
      return
    }
    setBusy(true)
    try {
      trackEvent('free_geo_article_schedule_publish', { article_id: articleId })
      await freeGeoArticleApi.schedulePublish(articleId, {
        boundAccountId,
        publishAt: publishAt ? new Date(publishAt).toISOString() : undefined,
      })
      setScheduleOpen(false)
      await load()
    } catch (e) {
      alert(e instanceof Error ? e.message : '提交失败')
    } finally {
      setBusy(false)
    }
  }

  const doConvertTask = async () => {
    if (!articleId) return
    setBusy(true)
    try {
      trackEvent('free_geo_article_convert_task', { article_id: articleId })
      const res = await freeGeoArticleApi.convertTask(articleId)
      alert('已生成正式任务草稿，前往确认')
      window.location.href = `/publisher/free-articles/${res.taskId}`
    } catch (e) {
      alert(e instanceof Error ? e.message : '转换失败')
    } finally {
      setBusy(false)
    }
  }

  const doStartGeoAnalysis = async () => {
    if (!detail) return
    if (!detail.article.brandId) {
      alert('请先选择或补充品牌后再发起 GEO 分析')
      return
    }
    trackEvent('free_geo_article_start_geo_analysis', { article_id: articleId, brand_id: detail.article.brandId })
    const seedKeywords = detail.latest?.keywords?.slice(0, 8).join(',') ?? ''
    window.location.href = `/publisher/geo-analysis?brandId=${detail.article.brandId}&seedKeywords=${encodeURIComponent(
      seedKeywords,
    )}`
  }

  if (!detail) return <p className="text-muted-foreground">加载中…</p>

  const statusBadge = derived?.statusBadge

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            to="/publisher/free-geo-articles"
            className="text-sm text-muted-foreground hover:text-primary"
          >
            ‹ 返回免费 GEO 文章
          </Link>
          <h1 className="mt-2 text-2xl font-bold">{detail.article.brandName}</h1>
          <p className="text-sm text-muted-foreground">
            文章 ID {articleId}
          </p>
        </div>
        {statusBadge ? (
          <Badge variant={statusBadge.tone as 'default' | 'secondary' | 'success' | 'warning' | 'danger' | 'info'}>
            {statusBadge.label}
          </Badge>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          disabled={busy || !latest || copyBusy}
          onClick={() => void doCopy()}
        >
          <Copy className="mr-2 h-4 w-4" />
          复制
        </Button>
        <Button variant="outline" disabled={busy || !latest} onClick={() => void doDownload('md')}>
          <Download className="mr-2 h-4 w-4" />
          下载 Markdown
        </Button>
        <Button variant="outline" disabled={busy || !latest} onClick={() => void doDownload('doc')}>
          <Download className="mr-2 h-4 w-4" />
          下载 Word
        </Button>
        <Button variant="outline" disabled={busy || detail.article.status === 'published'} onClick={() => void doStartGeoAnalysis()}>
          基于本文做 GEO 分析
        </Button>
      </div>

      {detail.article.status === 'generating' && (
        <Card className="border-blue-200 bg-blue-50/40">
          <CardContent className="flex items-center gap-3 py-6">
            <RefreshCw className="h-4 w-4 animate-spin text-primary" />
            <p className="text-sm">AI 正在生成文章预览…</p>
          </CardContent>
        </Card>
      )}

      {latest && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-base">文章预览与编辑</CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              {editMode === 'preview' ? (
                <Button size="sm" variant="secondary" onClick={() => setEditMode('edit')}>
                  编辑
                </Button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm" variant="secondary" disabled={busy} onClick={() => void doSave()}>
                    保存草稿
                  </Button>
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => setEditMode('preview')}>
                    取消
                  </Button>
                </div>
              )}
              <Button size="sm" variant="outline" disabled={busy} onClick={() => void doGenerate()}>
                重新生成
              </Button>
              <Button size="sm" onClick={() => void openSchedule()} disabled={busy || detail.article.status === 'converted_task'}>
                定时发布
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy || !!detail.article.convertedTaskId}
                onClick={() => void doConvertTask()}
              >
                转为正式任务
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>标题</Label>
              {editMode === 'edit' ? (
                <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
              ) : (
                <p className="whitespace-pre-wrap font-semibold">{previewTitle}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>摘要（不强制编辑）</Label>
              {editMode === 'edit' ? (
                <Input value={editSummary} onChange={(e) => setEditSummary(e.target.value)} />
              ) : (
                <p className="text-sm text-muted-foreground">{latest.summary}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>推荐关键词（不强制编辑）</Label>
              {editMode === 'edit' ? (
                <Input value={editKeywordsText} onChange={(e) => setEditKeywordsText(e.target.value)} />
              ) : (
                <p className="text-sm text-muted-foreground">{latest.keywords.join('、')}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>正文（Markdown）</Label>
              {editMode === 'edit' ? (
                <Textarea rows={14} value={editBody} onChange={(e) => setEditBody(e.target.value)} />
              ) : (
                <pre className="max-h-[520px] overflow-auto whitespace-pre-wrap rounded-md border bg-muted/30 p-4 text-sm">
                  {previewBody}
                </pre>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {scheduleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-lg border bg-card p-4">
            <h3 className="text-lg font-bold">定时发布到您的平台账号</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              只有你点击确定后，才会进入 Hermes 发布流程
            </p>
            <div className="mt-4 space-y-3">
              <div className="space-y-2">
                <Label>发布平台</Label>
                <p className="text-sm">{platformLabel(detail.article.publishPlatform)}</p>
              </div>
              <div className="space-y-2">
                <Label>绑定账号 *</Label>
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
              <div className="space-y-2">
                <Label>发布时间 *</Label>
                <Input type="datetime-local" value={publishAt} onChange={(e) => setPublishAt(e.target.value)} />
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button className="w-full" disabled={busy || !boundAccountId} onClick={() => void doSchedule()}>
                  确认进入 Hermes 发布
                </Button>
                <Button className="w-full" variant="outline" disabled={busy} onClick={() => setScheduleOpen(false)}>
                  取消
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

