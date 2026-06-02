import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { freeGeoArticleApi } from '@/api/free-geo-article-api'
import type { FreeGeoArticleDetail } from '@/types'
import { platformLabel } from '@/lib/publish-platforms'
import { freeGeoStatusBadge } from '@/lib/free-geo-article-status'
import { trackEvent } from '@/lib/analytics'

export default function PlatformFreeGeoArticleShowPage() {
  const { articleId = '' } = useParams()
  const [detail, setDetail] = useState<FreeGeoArticleDetail | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await freeGeoArticleApi.get(articleId)
      setDetail(d)
    } finally {
      setLoading(false)
    }
  }, [articleId])

  useEffect(() => {
    trackEvent('admin_free_geo_article_view', { article_id: articleId })
    void load()
  }, [articleId, load])

  const hermes = detail?.hermesTask

  const statusBadge = useMemo(() => {
    if (!detail) return null
    return freeGeoStatusBadge(detail.article.status, hermes?.status)
  }, [detail, hermes?.status])

  if (loading || !detail) return <p className="text-muted-foreground">加载中…</p>

  const latest = detail.latest

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            to="/platform/free-geo-articles"
            className="text-sm text-muted-foreground hover:text-primary"
          >
            ‹ 返回列表
          </Link>
          <h1 className="mt-2 text-2xl font-bold">{detail.article.brandName}</h1>
          <p className="text-sm text-muted-foreground">文章 ID {articleId}</p>
        </div>
        {statusBadge && <Badge variant={statusBadge.tone}>{statusBadge.label}</Badge>}
      </div>

      {latest ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">最新版本</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <Input value={latest.title} readOnly />
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">
                摘要：{latest.summary}
              </p>
              <p className="text-sm text-muted-foreground">
                关键词：{latest.keywords.join('、') || '—'}
              </p>
            </div>
            <Textarea value={latest.bodyMarkdown} readOnly rows={16} />
          </CardContent>
        </Card>
      ) : (
        <p className="text-sm text-muted-foreground">暂无版本内容</p>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">基础信息</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>行业：{detail.article.industry}</p>
          <p>文章类型：{detail.article.articleType}</p>
          <p>发布平台：{platformLabel(detail.article.publishPlatform)}</p>
          <p>状态：{detail.article.status}</p>
          {detail.article.convertedTaskId && <p>已转正式任务：{detail.article.convertedTaskId}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Hermes 发布执行</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {!hermes ? (
            <p className="text-muted-foreground">暂无 Hermes 执行记录</p>
          ) : (
            <>
              <p>执行状态：{hermes.status}</p>
              {hermes.errorMessage && (
                <p className="text-destructive">
                  {hermes.errorStage ? `[${hermes.errorStage}] ` : ''}
                  {hermes.errorMessage}
                </p>
              )}
              {hermes.publishedUrl && (
                <p>
                  发布链接：
                  <a className="ml-2 text-primary hover:underline" href={hermes.publishedUrl} target="_blank" rel="noreferrer">
                    {hermes.publishedUrl}
                  </a>
                </p>
              )}
              {hermes.screenshotUrl && (
                <img
                  src={hermes.screenshotUrl}
                  alt="发布截图"
                  className="max-h-64 w-full rounded-md border object-cover"
                />
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

