import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/contexts/auth-context'
import { demoApi } from '@/api/demo-actions'
import { trackEvent } from '@/lib/analytics'

export default function ProviderOnboardingPage() {
  const { user } = useAuth()
  const [displayName, setDisplayName] = useState(user.displayName)
  const [subjectType, setSubjectType] = useState('media_owner')
  const [industries, setIndustries] = useState('医美,口腔')
  const [contactName, setContactName] = useState('张医生')
  const [contactPhone, setContactPhone] = useState(user.phone ?? '13900000003')
  const [submitted, setSubmitted] = useState(false)

  const submit = async () => {
    try {
      await demoApi.submitOnboarding({
        displayName,
        subjectType,
        industryTags: industries.split(/[,，]/).map((s) => s.trim()).filter(Boolean),
        cities: ['南京'],
        contactName,
        contactPhone,
      })
      trackEvent('provider_onboarding_submit')
      setSubmitted(true)
      alert('入驻申请已提交，请等待平台审核（演示：平台端可通过 o2 审核 u4）')
    } catch (e) {
      alert(e instanceof Error ? e.message : '提交失败')
    }
  }

  if (user.providerApproved) {
    return (
      <Card>
        <CardContent className="py-10 text-center">
          <p className="font-medium text-emerald-700">已通过入驻审核</p>
          <Button className="mt-4" asChild>
            <Link to="/provider/marketplace">进入任务大厅</Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (submitted) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          申请审核中… 请使用平台端账号处理入驻审核。
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold">接单端入驻</h1>
      <Card>
        <CardHeader>
          <CardTitle>资质与资源</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>显示名称</Label>
            <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>接单身份</Label>
            <Input value={subjectType} onChange={(e) => setSubjectType(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>擅长行业（逗号分隔）</Label>
            <Input value={industries} onChange={(e) => setIndustries(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>案例说明</Label>
            <Textarea placeholder="媒体账号、案例链接…" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>联系人</Label>
              <Input value={contactName} onChange={(e) => setContactName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>联系电话</Label>
              <Input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
            </div>
          </div>
          <Button onClick={() => void submit()}>提交审核</Button>
        </CardContent>
      </Card>
    </div>
  )
}
