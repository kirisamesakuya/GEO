import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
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

export default function PlatformOnboardingPage() {
  const { onboarding, loading, refetch } = useMockDb()
  const [rejectReason, setRejectReason] = useState('资料不完整')

  if (loading) return <p className="text-muted-foreground">加载入驻申请…</p>

  const review = async (id: string, status: string, reason?: string) => {
    await demoApi.reviewOnboarding(id, status, reason)
    if (status === 'approved') trackEvent('admin_provider_approve')
    if (status === 'rejected') trackEvent('admin_provider_reject')
    await refetch()
    alert(status === 'approved' ? '已通过' : '已驳回')
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">入驻审核</h1>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>类型</TableHead>
                <TableHead>名称</TableHead>
                <TableHead>主体</TableHead>
                <TableHead>行业</TableHead>
                <TableHead>联系人</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {onboarding.map((o) => (
                <TableRow key={o.id}>
                  <TableCell>{o.roleType === 'publisher' ? '发布端' : '接单端'}</TableCell>
                  <TableCell className="font-medium">{o.displayName}</TableCell>
                  <TableCell>{o.subjectType}</TableCell>
                  <TableCell>{o.industryTags.join('、')}</TableCell>
                  <TableCell>
                    {o.contactName} {o.contactPhone}
                  </TableCell>
                  <TableCell>
                    <Badge variant={o.status === 'pending' ? 'warning' : 'secondary'}>
                      {o.status}
                    </Badge>
                    {o.rejectReason && (
                      <p className="mt-1 text-xs text-muted-foreground">{o.rejectReason}</p>
                    )}
                  </TableCell>
                  <TableCell className="space-x-1">
                    {o.status === 'pending' && (
                      <>
                        <Button size="sm" onClick={() => void review(o.id, 'approved')}>
                          通过
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void review(o.id, 'rejected', rejectReason)}
                        >
                          驳回
                        </Button>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <div className="flex items-center gap-2 text-sm">
        <span className="text-muted-foreground">驳回原因模板：</span>
        <Input className="max-w-xs" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
      </div>
    </div>
  )
}
