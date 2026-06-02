import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Circle, Loader2 } from 'lucide-react'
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
import { useAuth } from '@/contexts/auth-context'
import { demoApi } from '@/api/demo-actions'
import { PROVIDER_DEMO_PHONE } from '@/pages/home'
import { trackEvent } from '@/lib/analytics'
import { PROVIDER_SUBJECT_TYPES, subjectTypeLabel } from '@/lib/provider-subject-types'
import { cn } from '@/lib/utils'
import type { OnboardingApplication } from '@/types'

const STEPS = ['填写资质', '提交审核', '平台审核'] as const

export default function ProviderOnboardingPage() {
  const { user, refreshSession, logout } = useAuth()
  const [displayName, setDisplayName] = useState('')
  const [subjectType, setSubjectType] = useState('self_media')
  const [industries, setIndustries] = useState('')
  const [cities, setCities] = useState('')
  const [caseNote, setCaseNote] = useState('')
  const [resourcePlatform, setResourcePlatform] = useState('')
  const [resourceAccountName, setResourceAccountName] = useState('')
  const [resourceFollowers, setResourceFollowers] = useState('')
  const [resourceQuoteRange, setResourceQuoteRange] = useState('')
  const [resourceCaseLink, setResourceCaseLink] = useState('')
  const [contentFormats, setContentFormats] = useState('')
  const [contactName, setContactName] = useState('')
  const [contactPhone, setContactPhone] = useState('')
  const [myApplication, setMyApplication] = useState<OnboardingApplication | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const isDemoAccount = user.phone === PROVIDER_DEMO_PHONE

  const loadApplication = useCallback(async () => {
    try {
      const app = await demoApi.getMyOnboarding()
      setMyApplication(app)
    } catch {
      setMyApplication(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    setDisplayName(user.displayName || '')
    setContactPhone(user.phone ?? '')
    void loadApplication()
  }, [user.displayName, user.phone, loadApplication])

  useEffect(() => {
    if (!myApplication || myApplication.status === 'pending') return
    setDisplayName(myApplication.displayName)
    setSubjectType(myApplication.subjectType)
    setIndustries(myApplication.industryTags.join(', '))
    setCities(myApplication.cities.join(', '))
    setContactName(myApplication.contactName)
    setContactPhone(myApplication.contactPhone)
    if (myApplication.caseNote) setCaseNote(myApplication.caseNote)
    const firstAccount = myApplication.resourceAccounts?.[0]
    if (firstAccount) {
      setResourcePlatform(firstAccount.platform ?? '')
      setResourceAccountName(firstAccount.accountName ?? '')
      setResourceFollowers(firstAccount.followers ?? '')
      setResourceQuoteRange(firstAccount.quoteRange ?? '')
      setResourceCaseLink(firstAccount.caseLink ?? '')
    }
    if (myApplication.serviceCapabilities?.contentFormats?.length) {
      setContentFormats(myApplication.serviceCapabilities.contentFormats.join(', '))
    }
  }, [myApplication])

  const submit = async () => {
    if (!displayName.trim() || !contactName.trim() || !contactPhone.trim()) {
      alert('请填写显示名称、联系人与联系电话')
      return
    }
    const tags = industries.split(/[,，]/).map((s) => s.trim()).filter(Boolean)
    if (tags.length === 0) {
      alert('请填写至少一个擅长行业')
      return
    }
    setSubmitting(true)
    try {
      await demoApi.submitOnboarding({
        displayName: displayName.trim(),
        subjectType,
        industryTags: tags,
        cities: cities
          .split(/[,，]/)
          .map((s) => s.trim())
          .filter(Boolean),
        contactName: contactName.trim(),
        contactPhone: contactPhone.trim(),
        caseNote: caseNote.trim() || undefined,
        resourceAccounts: resourceAccountName.trim()
          ? [
              {
                platform: resourcePlatform.trim() || 'other',
                accountName: resourceAccountName.trim(),
                followers: resourceFollowers.trim() || undefined,
                quoteRange: resourceQuoteRange.trim() || undefined,
                caseLink: resourceCaseLink.trim() || undefined,
              },
            ]
          : [],
        serviceCapabilities: contentFormats.trim()
          ? {
              contentFormats: contentFormats
                .split(/[,，]/)
                .map((s) => s.trim())
                .filter(Boolean),
            }
          : undefined,
      })
      trackEvent('provider_onboarding_submit')
      await loadApplication()
    } catch (e) {
      alert(e instanceof Error ? e.message : '提交失败')
    } finally {
      setSubmitting(false)
    }
  }

  const refreshApproval = async () => {
    setRefreshing(true)
    try {
      await refreshSession()
      await loadApplication()
    } finally {
      setRefreshing(false)
    }
  }

  const restartDemo = async () => {
    if (!confirm('将清除当前入驻进度并恢复为「未入驻」，是否继续？')) return
    setRefreshing(true)
    try {
      await demoApi.resetProviderOnboarding(PROVIDER_DEMO_PHONE)
      logout()
      window.location.href = '/'
    } catch (e) {
      alert(e instanceof Error ? e.message : '重置失败')
    } finally {
      setRefreshing(false)
    }
  }

  const currentStep = user.providerApproved
    ? 3
    : myApplication?.status === 'pending'
      ? 2
      : 0

  if (loading) {
    return <p className="text-muted-foreground">加载入驻状态…</p>
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">接单端入驻</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            提交主体资质与服务能力，平台审核通过后可进入任务大厅
          </p>
        </div>
        {isDemoAccount && (
          <Button type="button" variant="outline" size="sm" disabled={refreshing} onClick={() => void restartDemo()}>
            重新体验（回首页）
          </Button>
        )}
      </div>

      <StepIndicator current={currentStep} approved={!!user.providerApproved} />

      {user.providerApproved ? (
        <Card>
          <CardContent className="space-y-4 py-10 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <p className="font-medium text-emerald-700">已通过入驻审核</p>
            <p className="text-sm text-muted-foreground">
              主体类型：{subjectTypeLabel(myApplication?.subjectType ?? subjectType)}
            </p>
            <Button asChild>
              <Link to="/provider/marketplace">进入任务大厅</Link>
            </Button>
          </CardContent>
        </Card>
      ) : myApplication?.status === 'pending' ? (
        <Card>
          <CardContent className="space-y-4 py-10 text-center text-sm">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
            <p className="font-medium">入驻申请审核中</p>
            <p className="text-muted-foreground">
              已提交「{myApplication.displayName}」（{subjectTypeLabel(myApplication.subjectType)}）
            </p>
            <p className="text-xs text-muted-foreground">
              请使用平台端 13800000000 登录，在「入驻审核」中通过或驳回
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button type="button" variant="outline" disabled={refreshing} onClick={() => void refreshApproval()}>
                {refreshing ? '刷新中…' : '刷新审核状态'}
              </Button>
              {isDemoAccount && (
                <Button type="button" variant="secondary" disabled={refreshing} onClick={() => void restartDemo()}>
                  重新体验未入驻
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {myApplication?.status === 'rejected' && (
            <Card className="border-destructive/30 bg-destructive/5">
              <CardContent className="py-4 text-sm">
                <p className="font-medium text-destructive">入驻申请已驳回</p>
                {myApplication.rejectReason && (
                  <p className="mt-1 text-muted-foreground">原因：{myApplication.rejectReason}</p>
                )}
              </CardContent>
            </Card>
          )}
          <OnboardingForm
            displayName={displayName}
            setDisplayName={setDisplayName}
            subjectType={subjectType}
            setSubjectType={setSubjectType}
            industries={industries}
            setIndustries={setIndustries}
            cities={cities}
            setCities={setCities}
            caseNote={caseNote}
            setCaseNote={setCaseNote}
            resourcePlatform={resourcePlatform}
            setResourcePlatform={setResourcePlatform}
            resourceAccountName={resourceAccountName}
            setResourceAccountName={setResourceAccountName}
            resourceFollowers={resourceFollowers}
            setResourceFollowers={setResourceFollowers}
            resourceQuoteRange={resourceQuoteRange}
            setResourceQuoteRange={setResourceQuoteRange}
            resourceCaseLink={resourceCaseLink}
            setResourceCaseLink={setResourceCaseLink}
            contentFormats={contentFormats}
            setContentFormats={setContentFormats}
            contactName={contactName}
            setContactName={setContactName}
            contactPhone={contactPhone}
            setContactPhone={setContactPhone}
            submitting={submitting}
            onSubmit={() => void submit()}
          />
        </>
      )}
    </div>
  )
}

function StepIndicator({ current, approved }: { current: number; approved: boolean }) {
  return (
    <ol className="flex items-center justify-between gap-2 text-xs">
      {STEPS.map((label, i) => {
        const done = approved ? true : i < current
        const active = !approved && i === current
        return (
          <li key={label} className="flex flex-1 flex-col items-center gap-1">
            {done ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            ) : active ? (
              <Circle className="h-5 w-5 text-primary fill-primary/20" />
            ) : (
              <Circle className="h-5 w-5 text-muted-foreground/40" />
            )}
            <span className={cn(active && 'font-medium text-primary', done && 'text-emerald-700')}>
              {label}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function OnboardingForm({
  displayName,
  setDisplayName,
  subjectType,
  setSubjectType,
  industries,
  setIndustries,
  cities,
  setCities,
  caseNote,
  setCaseNote,
  resourcePlatform,
  setResourcePlatform,
  resourceAccountName,
  setResourceAccountName,
  resourceFollowers,
  setResourceFollowers,
  resourceQuoteRange,
  setResourceQuoteRange,
  resourceCaseLink,
  setResourceCaseLink,
  contentFormats,
  setContentFormats,
  contactName,
  setContactName,
  contactPhone,
  setContactPhone,
  submitting,
  onSubmit,
}: {
  displayName: string
  setDisplayName: (v: string) => void
  subjectType: string
  setSubjectType: (v: string) => void
  industries: string
  setIndustries: (v: string) => void
  cities: string
  setCities: (v: string) => void
  caseNote: string
  setCaseNote: (v: string) => void
  resourcePlatform: string
  setResourcePlatform: (v: string) => void
  resourceAccountName: string
  setResourceAccountName: (v: string) => void
  resourceFollowers: string
  setResourceFollowers: (v: string) => void
  resourceQuoteRange: string
  setResourceQuoteRange: (v: string) => void
  resourceCaseLink: string
  setResourceCaseLink: (v: string) => void
  contentFormats: string
  setContentFormats: (v: string) => void
  contactName: string
  setContactName: (v: string) => void
  contactPhone: string
  setContactPhone: (v: string) => void
  submitting: boolean
  onSubmit: () => void
}) {
  const selectedSubject = PROVIDER_SUBJECT_TYPES.find((t) => t.id === subjectType)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">入驻资料</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-md border bg-muted/20 p-3">
          <p className="text-sm font-medium">1) 主体信息</p>
        </div>
        <div className="space-y-2">
          <Label>对外显示名称 *</Label>
          <Input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="例：知乎医疗号 · 张医生团队"
          />
        </div>
        <div className="space-y-2">
          <Label>主体类型 *</Label>
          <Select value={subjectType} onValueChange={setSubjectType}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PROVIDER_SUBJECT_TYPES.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {selectedSubject && (
            <p className="text-xs text-muted-foreground">{selectedSubject.desc}</p>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>擅长行业 *</Label>
            <Input
              value={industries}
              onChange={(e) => setIndustries(e.target.value)}
              placeholder="医美, 口腔, SaaS（逗号分隔）"
            />
          </div>
          <div className="space-y-2">
            <Label>服务城市</Label>
            <Input
              value={cities}
              onChange={(e) => setCities(e.target.value)}
              placeholder="南京, 上海"
            />
          </div>
        </div>
        <div className="rounded-md border bg-muted/20 p-3">
          <p className="text-sm font-medium">2) 资源账号</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>账号平台</Label>
            <Input
              value={resourcePlatform}
              onChange={(e) => setResourcePlatform(e.target.value)}
              placeholder="知乎/小红书/抖音/B站/公众号等"
            />
          </div>
          <div className="space-y-2">
            <Label>账号名称</Label>
            <Input
              value={resourceAccountName}
              onChange={(e) => setResourceAccountName(e.target.value)}
              placeholder="例：知乎医疗号-XX团队"
            />
          </div>
          <div className="space-y-2">
            <Label>粉丝量级</Label>
            <Input
              value={resourceFollowers}
              onChange={(e) => setResourceFollowers(e.target.value)}
              placeholder="例：10w+"
            />
          </div>
          <div className="space-y-2">
            <Label>报价区间</Label>
            <Input
              value={resourceQuoteRange}
              onChange={(e) => setResourceQuoteRange(e.target.value)}
              placeholder="例：500-3000/篇"
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label>案例链接</Label>
          <Input
            value={resourceCaseLink}
            onChange={(e) => setResourceCaseLink(e.target.value)}
            placeholder="https://..."
          />
        </div>
        <div className="space-y-2">
          <Label>内容形式（选填）</Label>
          <Input
            value={contentFormats}
            onChange={(e) => setContentFormats(e.target.value)}
            placeholder="图文, 短视频, 问答（逗号分隔）"
          />
          <p className="text-xs text-muted-foreground">
            擅长行业与服务城市已在「主体信息」填写；报价可在资源账号中说明
          </p>
        </div>
        <div className="space-y-2">
          <Label>案例与资源说明</Label>
          <Textarea
            rows={4}
            value={caseNote}
            onChange={(e) => setCaseNote(e.target.value)}
            placeholder="媒体账号主页、代表案例链接、粉丝量级、内容形式等"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>联系人 *</Label>
            <Input value={contactName} onChange={(e) => setContactName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>联系电话 *</Label>
            <Input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          提交后可在「资源管理」继续补充媒体账号；审核通过前无法浏览任务大厅。
        </p>
        <Button type="button" className="w-full sm:w-auto" disabled={submitting} onClick={onSubmit}>
          {submitting ? '提交中…' : '提交入驻审核'}
        </Button>
      </CardContent>
    </Card>
  )
}
