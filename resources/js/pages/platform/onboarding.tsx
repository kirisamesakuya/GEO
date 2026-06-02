import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useMockDb } from '@/contexts/mock-db-context'
import { demoApi } from '@/api/demo-actions'
import { trackEvent } from '@/lib/analytics'
import { subjectTypeLabel } from '@/lib/provider-subject-types'
import { formatDateTime } from '@/lib/utils'
import type { OnboardingApplication, OnboardingReviewLog } from '@/types'

const STATUS_LABEL: Record<OnboardingApplication['status'], string> = {
  pending: '待审核',
  approved: '已通过',
  rejected: '已驳回',
  need_more_info: '需补充材料',
  frozen: '已冻结',
}

function canReview(status: OnboardingApplication['status']) {
  return status === 'pending' || status === 'need_more_info'
}

export default function PlatformOnboardingPage() {
  const { onboarding, loading, refetch } = useMockDb()
  const [detailTarget, setDetailTarget] = useState<OnboardingApplication | null>(null)
  const [approveTarget, setApproveTarget] = useState<OnboardingApplication | null>(null)
  const [rejectTarget, setRejectTarget] = useState<OnboardingApplication | null>(null)
  const [needInfoTarget, setNeedInfoTarget] = useState<OnboardingApplication | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [needInfoReason, setNeedInfoReason] = useState('')
  const [reviewLogs, setReviewLogs] = useState<OnboardingReviewLog[]>([])
  const [busy, setBusy] = useState(false)

  if (loading) return <p className="text-muted-foreground">加载入驻申请…</p>

  const openReject = (item: OnboardingApplication) => {
    setRejectReason('')
    setRejectTarget(item)
  }

  const openNeedInfo = (item: OnboardingApplication) => {
    setNeedInfoReason('')
    setNeedInfoTarget(item)
  }

  const openDetail = async (item: OnboardingApplication) => {
    setDetailTarget(item)
    try {
      setReviewLogs(await demoApi.getOnboardingLogs(item.id))
    } catch {
      setReviewLogs([])
    }
  }

  const closeApprove = () => setApproveTarget(null)
  const closeReject = () => {
    setRejectTarget(null)
    setRejectReason('')
  }
  const closeNeedInfo = () => {
    setNeedInfoTarget(null)
    setNeedInfoReason('')
  }

  const submitReview = async (
    id: string,
    status: 'approved' | 'rejected' | 'need_more_info',
    reason?: string,
  ) => {
    setBusy(true)
    try {
      await demoApi.reviewOnboarding(id, status, reason)
      if (status === 'approved') trackEvent('admin_provider_approve')
      if (status === 'rejected') trackEvent('admin_provider_reject')
      await refetch()
      closeApprove()
      closeReject()
      closeNeedInfo()
    } finally {
      setBusy(false)
    }
  }

  const confirmApprove = () => {
    if (!approveTarget) return
    void submitReview(approveTarget.id, 'approved')
  }

  const confirmReject = () => {
    if (!rejectTarget) return
    const reason = rejectReason.trim()
    if (!reason) return
    void submitReview(rejectTarget.id, 'rejected', reason)
  }

  const confirmNeedInfo = () => {
    if (!needInfoTarget) return
    const reason = needInfoReason.trim()
    if (!reason) return
    void submitReview(needInfoTarget.id, 'need_more_info', reason)
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">入驻审核</h1>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>名称</TableHead>
                <TableHead>主体</TableHead>
                <TableHead>行业</TableHead>
                <TableHead>联系人</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>最后审核</TableHead>
                <TableHead className="min-w-[180px]">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {onboarding.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                    暂无入驻申请
                  </TableCell>
                </TableRow>
              ) : (
                onboarding.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-medium">{o.displayName}</TableCell>
                    <TableCell>{subjectTypeLabel(o.subjectType)}</TableCell>
                    <TableCell>{o.industryTags.join('、')}</TableCell>
                    <TableCell>
                      {o.contactName} {o.contactPhone}
                    </TableCell>
                    <TableCell>
                      <Badge variant={canReview(o.status) ? 'warning' : 'secondary'}>
                        {STATUS_LABEL[o.status] ?? o.status}
                      </Badge>
                      {o.rejectReason && (
                        <p className="mt-1 text-xs text-muted-foreground">{o.rejectReason}</p>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {o.latestReviewAction ? (
                        <>
                          <p>{o.latestReviewAction}</p>
                          <p>{o.latestReviewOperatorName ?? '系统'}</p>
                          <p>{o.latestReviewAt ? formatDateTime(o.latestReviewAt) : '—'}</p>
                        </>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell>
                      {canReview(o.status) ? (
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" variant="ghost" onClick={() => void openDetail(o)}>
                            查看详情
                          </Button>
                          <Button size="sm" onClick={() => setApproveTarget(o)}>
                            审核资料
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => openReject(o)}>
                            驳回
                          </Button>
                          <Button size="sm" variant="secondary" onClick={() => openNeedInfo(o)}>
                            需补充材料
                          </Button>
                        </div>
                      ) : (
                        <Button size="sm" variant="ghost" onClick={() => void openDetail(o)}>
                          查看详情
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

      <Dialog open={!!approveTarget} onOpenChange={(open) => !open && closeApprove()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认通过入驻？</DialogTitle>
            <DialogDescription>
              将通过「{approveTarget?.displayName}」的接单端入驻申请。通过后该账号可进入任务大厅接单。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={closeApprove} disabled={busy}>
              取消
            </Button>
            <Button type="button" disabled={busy} onClick={confirmApprove}>
              {busy ? '处理中…' : '确认通过'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!rejectTarget} onOpenChange={(open) => !open && closeReject()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>驳回入驻申请</DialogTitle>
            <DialogDescription>
              将驳回「{rejectTarget?.displayName}」的申请，请填写驳回原因（接单端可见）。
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="reject-reason">驳回原因</Label>
            <Textarea
              id="reject-reason"
              rows={4}
              placeholder="请说明需补充或不符合要求的具体原因…"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={closeReject} disabled={busy}>
              取消
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={busy || !rejectReason.trim()}
              onClick={confirmReject}
            >
              {busy ? '处理中…' : '确认驳回'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!needInfoTarget} onOpenChange={(open) => !open && closeNeedInfo()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>要求补充材料</DialogTitle>
            <DialogDescription>
              将把申请状态改为「需补充材料」，请给出明确补充项。
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setNeedInfoReason('请补充资源账号主页链接与粉丝截图。')}>
              账号证明缺失
            </Button>
            <Button size="sm" variant="outline" onClick={() => setNeedInfoReason('请补充至少 2 个可验证的历史案例链接。')}>
              案例不足
            </Button>
            <Button size="sm" variant="outline" onClick={() => setNeedInfoReason('请补充内容形式（如图文、短视频）与资源账号报价说明。')}>
              内容与报价说明
            </Button>
          </div>
          <div className="space-y-2">
            <Label htmlFor="need-info-reason">补充说明</Label>
            <Textarea
              id="need-info-reason"
              rows={4}
              value={needInfoReason}
              onChange={(e) => setNeedInfoReason(e.target.value)}
              placeholder="请明确补充哪些材料、格式要求和提交方式…"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeNeedInfo} disabled={busy}>
              取消
            </Button>
            <Button disabled={busy || !needInfoReason.trim()} onClick={confirmNeedInfo}>
              {busy ? '处理中…' : '通知补充'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!detailTarget} onOpenChange={(open) => !open && setDetailTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>入驻申请详情</DialogTitle>
            <DialogDescription>用于客服/审核追溯申请信息与处理结果</DialogDescription>
          </DialogHeader>
          {detailTarget && (
            <div className="space-y-2 text-sm">
              <p>申请主体：{detailTarget.displayName}</p>
              <p>主体类型：{subjectTypeLabel(detailTarget.subjectType)}</p>
              <p>行业标签：{detailTarget.industryTags.join('、') || '—'}</p>
              <p>服务城市：{detailTarget.cities.join('、') || '—'}</p>
              <p>联系人：{detailTarget.contactName} {detailTarget.contactPhone}</p>
              <p>案例说明：{detailTarget.caseNote ?? '—'}</p>
              <p>资源账号：</p>
              {detailTarget.resourceAccounts?.length ? (
                <div className="space-y-1 rounded-md border p-2 text-xs">
                  {detailTarget.resourceAccounts.map((acc, idx) => (
                    <p key={`${acc.platform}-${idx}`}>
                      {acc.platform} · {acc.accountName}
                      {acc.followers ? ` · 粉丝 ${acc.followers}` : ''}
                      {acc.quoteRange ? ` · 报价 ${acc.quoteRange}` : ''}
                    </p>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">—</p>
              )}
              <p>
                内容形式：
                {detailTarget.serviceCapabilities?.contentFormats?.join('、') || '—'}
              </p>
              {(detailTarget.serviceCapabilities?.serviceIndustries?.length ||
                detailTarget.serviceCapabilities?.serviceCities?.length ||
                detailTarget.serviceCapabilities?.revisionPolicy ||
                detailTarget.serviceCapabilities?.settlementRule ||
                detailTarget.pricingSchedule?.basePrice) && (
                <div className="rounded-md border border-dashed p-2 text-xs text-muted-foreground">
                  <p className="font-medium text-foreground">历史补充字段</p>
                  {detailTarget.serviceCapabilities?.serviceIndustries?.length ? (
                    <p>可接行业：{detailTarget.serviceCapabilities.serviceIndustries.join('、')}</p>
                  ) : null}
                  {detailTarget.serviceCapabilities?.serviceCities?.length ? (
                    <p>服务城市：{detailTarget.serviceCapabilities.serviceCities.join('、')}</p>
                  ) : null}
                  {detailTarget.serviceCapabilities?.revisionPolicy ? (
                    <p>返修规则：{detailTarget.serviceCapabilities.revisionPolicy}</p>
                  ) : null}
                  {detailTarget.serviceCapabilities?.settlementRule ? (
                    <p>结算规则：{detailTarget.serviceCapabilities.settlementRule}</p>
                  ) : null}
                  {detailTarget.pricingSchedule?.basePrice ? (
                    <p>基础报价：{detailTarget.pricingSchedule.basePrice}</p>
                  ) : null}
                  {detailTarget.pricingSchedule?.urgentSurcharge ? (
                    <p>加急加价：{detailTarget.pricingSchedule.urgentSurcharge}</p>
                  ) : null}
                  {detailTarget.pricingSchedule?.nextAvailableDate ? (
                    <p>最早可接：{detailTarget.pricingSchedule.nextAvailableDate}</p>
                  ) : null}
                  {detailTarget.pricingSchedule?.monthlyCapacity ? (
                    <p>月容量：{detailTarget.pricingSchedule.monthlyCapacity}</p>
                  ) : null}
                </div>
              )}
              <p>审核状态：{STATUS_LABEL[detailTarget.status] ?? detailTarget.status}</p>
              <p>驳回/备注：{detailTarget.rejectReason ?? '—'}</p>
              <p className="text-xs text-muted-foreground">申请时间：{detailTarget.createdAt}</p>
              <div className="space-y-1 rounded-md border p-2 text-xs">
                <p className="font-medium">审核历史</p>
                {reviewLogs.length === 0 ? (
                  <p className="text-muted-foreground">暂无审核记录</p>
                ) : (
                  reviewLogs.map((log) => (
                    <p key={log.id}>
                      {formatDateTime(log.createdAt)} · {log.operatorName ?? log.operatorId ?? '系统'} ·{' '}
                      {log.action}
                      {log.reason ? ` · ${log.reason}` : ''}
                    </p>
                  ))
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailTarget(null)}>
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
