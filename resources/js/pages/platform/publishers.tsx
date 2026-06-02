import { Fragment, useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatCurrency } from '@/lib/utils'
import { platformApi } from '@/api/platform-api'
import { useMockDb } from '@/contexts/mock-db-context'

export default function PlatformPublishersPage() {
  const { publisherAccounts, loading, refetch } = useMockDb()
  const [busyId, setBusyId] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const toggle = async (userId: string, disabled: boolean) => {
    setBusyId(userId)
    try {
      await platformApi.setUserDisabled(userId, disabled)
      await refetch()
    } catch (e) {
      alert(e instanceof Error ? e.message : '操作失败')
    } finally {
      setBusyId(null)
    }
  }

  if (loading) return <p className="text-muted-foreground">加载商家…</p>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">商家账号</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          两套账户均为人民币，但资金池分离：投放预算在本平台；分析算力在 Agent云 充值并同步
        </p>
      </div>
      <Card className="border-muted bg-muted/20">
        <CardContent className="grid gap-4 py-4 text-sm md:grid-cols-2">
          <div>
            <p className="font-medium">投放预算（人民币）</p>
            <p className="mt-1 text-muted-foreground">
              账户余额 + 各项目冻结/可用。在本平台充值或划拨，用于发布与验收任务。
            </p>
          </div>
          <div>
            <p className="font-medium">GEO 分析算力（¥）</p>
            <p className="mt-1 text-muted-foreground">
              Agent云 账户余额同步；按元扣费（标准分析约 ¥48/次）。与投放预算不互通、不可合并支付。
            </p>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>发布端用户与账户</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-8" />
                <TableHead>商家</TableHead>
                <TableHead>手机号</TableHead>
                <TableHead>投放账户余额</TableHead>
                <TableHead>项目可用</TableHead>
                <TableHead>可支配合计</TableHead>
                <TableHead title="Agent云 同步，单位：元">分析算力余额</TableHead>
                <TableHead>品牌</TableHead>
                <TableHead>状态</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {publisherAccounts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} className="text-center text-muted-foreground">
                    暂无发布端用户
                  </TableCell>
                </TableRow>
              ) : (
                publisherAccounts.map((acc) => {
                  const expanded = expandedId === acc.user.id
                  return (
                    <Fragment key={acc.user.id}>
                      <TableRow>
                        <TableCell>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            aria-label={expanded ? '收起' : '展开品牌'}
                            onClick={() =>
                              setExpandedId(expanded ? null : acc.user.id)
                            }
                          >
                            {expanded ? (
                              <ChevronDown className="h-4 w-4" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                          </Button>
                        </TableCell>
                        <TableCell className="font-medium">{acc.user.displayName}</TableCell>
                        <TableCell>{acc.user.phone ?? '—'}</TableCell>
                        <TableCell>{formatCurrency(acc.walletBalance)}</TableCell>
                        <TableCell>{formatCurrency(acc.projectAvailableBudget)}</TableCell>
                        <TableCell className="font-medium text-primary">
                          {formatCurrency(acc.accountTotalAvailable)}
                        </TableCell>
                        <TableCell>{formatCurrency(acc.computeBalance)}</TableCell>
                        <TableCell>
                          {acc.brandCount} 品牌 / {acc.projectCount} 项目
                        </TableCell>
                        <TableCell>
                          <Badge variant={acc.user.disabled ? 'danger' : 'success'}>
                            {acc.user.disabled ? '已禁用' : '正常'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={busyId === acc.user.id}
                            onClick={() => void toggle(acc.user.id, !acc.user.disabled)}
                          >
                            {acc.user.disabled ? '解除禁用' : '禁用账号'}
                          </Button>
                        </TableCell>
                      </TableRow>
                      {expanded && (
                        <TableRow>
                          <TableCell colSpan={10} className="bg-muted/30 p-0">
                            <div className="px-6 py-4">
                              <p className="mb-3 text-sm font-medium">品牌预算明细</p>
                              {acc.brands.length === 0 ? (
                                <p className="text-sm text-muted-foreground">暂无品牌</p>
                              ) : (
                                <Table>
                                  <TableHeader>
                                    <TableRow>
                                      <TableHead>品牌</TableHead>
                                      <TableHead>项目数</TableHead>
                                      <TableHead>总预算</TableHead>
                                      <TableHead>已冻结</TableHead>
                                      <TableHead>可用</TableHead>
                                      <TableHead>状态</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {acc.brands.map((b) => (
                                      <TableRow key={b.brandId}>
                                        <TableCell>{b.brandName}</TableCell>
                                        <TableCell>{b.projectCount}</TableCell>
                                        <TableCell>{formatCurrency(b.totalBudget)}</TableCell>
                                        <TableCell>{formatCurrency(b.frozenBudget)}</TableCell>
                                        <TableCell>{formatCurrency(b.availableBudget)}</TableCell>
                                        <TableCell>
                                          <Badge
                                            variant={
                                              b.status === 'active' ? 'success' : 'secondary'
                                            }
                                          >
                                            {b.status === 'active' ? '启用' : '已归档'}
                                          </Badge>
                                        </TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              )}
                              <p className="mt-3 text-xs text-muted-foreground">
                                项目总预算 {formatCurrency(acc.projectTotalBudget)} · 已冻结{' '}
                                {formatCurrency(acc.projectFrozenBudget)}
                              </p>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
