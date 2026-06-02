import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { freeArticleApi } from '@/api/free-article-api'
import { trackEvent } from '@/lib/analytics'
import { ARTICLE_STYLES, PUBLISH_PLATFORMS } from '@/lib/publish-platforms'
import { useMvpData } from '@/contexts/mvp-data-context'
import type { PlatformAccount } from '@/types'

export default function FreeArticleCreatePage() {
  const [params] = useSearchParams()
  const brandIdParam = params.get('brandId') ?? ''
  const navigate = useNavigate()
  const { activeBrands } = useMvpData()
  const [brandId, setBrandId] = useState(brandIdParam)
  const [topic, setTopic] = useState('')
  const [keywords, setKeywords] = useState('')
  const [style, setStyle] = useState('专业')
  const [publishPlatform, setPublishPlatform] = useState('zhihu')
  const [publishMode, setPublishMode] = useState<'immediate' | 'scheduled'>('scheduled')
  const [publishAt, setPublishAt] = useState('2026-06-03T10:00')
  const [boundAccountId, setBoundAccountId] = useState('')
  const [accounts, setAccounts] = useState<PlatformAccount[]>([])
  const [busy, setBusy] = useState(false)

  const selectedBrand = activeBrands.find((b) => b.id === brandId)

  useEffect(() => {
    if (!brandId && activeBrands[0]?.id) setBrandId(activeBrands[0].id)
  }, [activeBrands, brandId])

  useEffect(() => {
    if (selectedBrand?.keywords && !keywords) setKeywords(selectedBrand.keywords)
  }, [selectedBrand, keywords])

  useEffect(() => {
    void freeArticleApi.listAccounts().then(setAccounts).catch(() => setAccounts([]))
  }, [])

  useEffect(() => {
    const match = accounts.find((a) => a.platform === publishPlatform)
    if (match) setBoundAccountId(match.id)
  }, [publishPlatform, accounts])

  const submit = async () => {
    if (!brandId || !topic.trim()) {
      alert('请填写品牌与文章主题')
      return
    }
    setBusy(true)
    try {
      const bundle = await freeArticleApi.create({
        brandId,
        topic: topic.trim(),
        keywords: keywords.trim() || undefined,
        style,
        publishPlatform,
        publishMode,
        publishAt: publishMode === 'scheduled' ? new Date(publishAt).toISOString() : undefined,
        boundAccountId: boundAccountId || undefined,
      })
      trackEvent('free_article_task_create', { task_id: bundle.task.id, brand_id: brandId })
      navigate(`/publisher/free-articles/${bundle.task.id}`)
    } catch (e) {
      alert(e instanceof Error ? e.message : '创建失败')
    } finally {
      setBusy(false)
    }
  }

  if (activeBrands.length === 0) {
    return (
      <div className="mx-auto max-w-lg space-y-4 text-center">
        <h1 className="text-2xl font-bold">创建免费文章任务</h1>
        <p className="text-muted-foreground">请先创建品牌资料</p>
        <Button asChild>
          <Link to="/publisher/brands/create">新增品牌</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link to="/publisher/create" className="text-sm text-muted-foreground hover:text-primary">
        ‹ 返回创建入口
      </Link>
      <h1 className="text-2xl font-bold">创建免费文章任务</h1>
      <Card>
        <CardHeader>
          <CardTitle>任务信息</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>关联品牌</Label>
            <Select value={brandId} onValueChange={setBrandId}>
              <SelectTrigger>
                <SelectValue />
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
            <Label htmlFor="topic">文章主题</Label>
            <Input id="topic" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="如：南京牙齿矫正怎么选" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="keywords">目标关键词</Label>
            <Input id="keywords" value={keywords} onChange={(e) => setKeywords(e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>文章风格</Label>
              <Select value={style} onValueChange={setStyle}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ARTICLE_STYLES.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>发布平台</Label>
              <Select value={publishPlatform} onValueChange={setPublishPlatform}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PUBLISH_PLATFORMS.map((p) => (
                    <SelectItem key={p.value} value={p.value}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>发布时间</Label>
              <Select
                value={publishMode}
                onValueChange={(v) => setPublishMode(v as 'immediate' | 'scheduled')}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="immediate">立即发布</SelectItem>
                  <SelectItem value="scheduled">定时发布</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {publishMode === 'scheduled' && (
              <div className="space-y-2">
                <Label htmlFor="publishAt">计划时间</Label>
                <Input
                  id="publishAt"
                  type="datetime-local"
                  value={publishAt}
                  onChange={(e) => setPublishAt(e.target.value)}
                />
              </div>
            )}
          </div>
          <div className="space-y-2">
            <Label>绑定账号</Label>
            <Select value={boundAccountId} onValueChange={setBoundAccountId}>
              <SelectTrigger>
                <SelectValue placeholder="选择平台账号" />
              </SelectTrigger>
              <SelectContent>
                {accounts.length === 0 ? (
                  <SelectItem value="none" disabled>
                    暂无账号，确认前需绑定
                  </SelectItem>
                ) : (
                  accounts.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.accountName} ({a.platform})
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              使用您自己的平台账号，由 Hermes 本地客户端执行发布
            </p>
          </div>
          <Button disabled={busy} onClick={() => void submit()}>
            {busy ? '创建中…' : '创建并生成文章'}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
