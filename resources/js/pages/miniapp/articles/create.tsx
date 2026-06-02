import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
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

export default function MiniappArticleCreatePage() {
  const navigate = useNavigate()
  const { activeBrands } = useMvpData()
  const [brandId, setBrandId] = useState('')
  const [topic, setTopic] = useState('')
  const [publishPlatform, setPublishPlatform] = useState('zhihu')
  const [style, setStyle] = useState('专业')
  const [accounts, setAccounts] = useState<PlatformAccount[]>([])
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (activeBrands[0]?.id) setBrandId(activeBrands[0].id)
  }, [activeBrands])

  useEffect(() => {
    void freeArticleApi.listAccounts().then(setAccounts).catch(() => [])
  }, [])

  const submit = async () => {
    if (!brandId || !topic.trim()) {
      alert('请填写品牌和主题')
      return
    }
    setBusy(true)
    try {
      const acc = accounts.find((a) => a.platform === publishPlatform)
      const bundle = await freeArticleApi.create({
        brandId,
        topic: topic.trim(),
        style,
        publishPlatform,
        publishMode: 'scheduled',
        publishAt: new Date(Date.now() + 86400000).toISOString(),
        boundAccountId: acc?.id,
      })
      trackEvent('miniapp_task_create', { task_id: bundle.task.id, brand_id: brandId })
      navigate(`/miniapp/articles/${bundle.task.id}`)
    } catch (e) {
      alert(e instanceof Error ? e.message : '创建失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <Link to="/miniapp/articles" className="text-sm text-muted-foreground hover:text-primary">
        ‹ 返回
      </Link>
      <h2 className="text-lg font-bold">创建免费文章</h2>
      <div className="space-y-3">
        <div className="space-y-1">
          <Label>品牌</Label>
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
        <div className="space-y-1">
          <Label>文章主题</Label>
          <Input value={topic} onChange={(e) => setTopic(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label>平台</Label>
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
        <div className="space-y-1">
          <Label>风格</Label>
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
        <Button className="w-full" disabled={busy} onClick={() => void submit()}>
          创建并生成
        </Button>
      </div>
    </div>
  )
}
