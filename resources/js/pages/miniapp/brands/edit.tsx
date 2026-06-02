import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useMvpData } from '@/contexts/mvp-data-context'
import type { Brand } from '@/types'

export default function MiniappBrandEditPage() {
  const { brandId = '' } = useParams()
  const navigate = useNavigate()
  const { getBrand, upsertBrand } = useMvpData()
  const brand = getBrand(brandId)
  const [form, setForm] = useState<Partial<Brand>>({})
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (brand) {
      setForm({
        id: brand.id,
        name: brand.name,
        industry: brand.industry,
        city: brand.city,
        businessDescription: brand.businessDescription,
        keywords: brand.keywords,
        status: brand.status,
      })
    }
  }, [brand])

  if (!brand) return <p className="text-muted-foreground">品牌不存在</p>

  const save = async () => {
    if (!form.name?.trim() || !form.industry?.trim() || !form.businessDescription?.trim()) {
      alert('请填写品牌名称、行业和主营业务')
      return
    }
    setBusy(true)
    try {
      await upsertBrand(form as Brand)
      navigate('/miniapp/me')
    } catch (e) {
      alert(e instanceof Error ? e.message : '保存失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <Link to="/miniapp/me" className="text-sm text-muted-foreground hover:text-primary">
        ‹ 返回
      </Link>
      <h2 className="text-lg font-bold">编辑品牌</h2>
      <div className="space-y-3">
        <div className="space-y-1">
          <Label>品牌名称</Label>
          <Input value={form.name ?? ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div className="space-y-1">
          <Label>行业</Label>
          <Input value={form.industry ?? ''} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
        </div>
        <div className="space-y-1">
          <Label>城市</Label>
          <Input value={form.city ?? ''} onChange={(e) => setForm({ ...form, city: e.target.value })} />
        </div>
        <div className="space-y-1">
          <Label>主营业务</Label>
          <Textarea
            value={form.businessDescription ?? ''}
            onChange={(e) => setForm({ ...form, businessDescription: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label>关键词</Label>
          <Input value={form.keywords ?? ''} onChange={(e) => setForm({ ...form, keywords: e.target.value })} />
        </div>
        <Button className="w-full" disabled={busy} onClick={() => void save()}>
          保存
        </Button>
      </div>
    </div>
  )
}
