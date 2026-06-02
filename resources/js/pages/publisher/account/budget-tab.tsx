import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/lib/utils'
import { useMockDb } from '@/contexts/mock-db-context'
import { AGENTSYUN_WALLET_URL, walletApi } from '@/api/wallet-api'
import { trackEvent } from '@/lib/analytics'
import type { PublisherWalletSummary } from '@/types'

export function PublisherBudgetTab({ wallet }: { wallet: PublisherWalletSummary }) {
  const { refetch, externalRechargeUrl } = useMockDb()
  const rechargeUrl = externalRechargeUrl.includes('example.com')
    ? AGENTSYUN_WALLET_URL
    : externalRechargeUrl

  const mockRecharge = async () => {
    await walletApi.mockRecharge(1000)
    trackEvent('budget_recharge_sync', { amount: 1000 })
    await refetch()
    alert('演示：已模拟充值 ¥1,000 到投放账户余额')
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">账户余额</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-primary">{formatCurrency(wallet.walletBalance)}</p>
            <p className="mt-1 text-xs text-muted-foreground">可充值、可划入新项目</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">项目中可用</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{formatCurrency(wallet.projectAvailableBudget)}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              已冻结 {formatCurrency(wallet.projectFrozenBudget)} · 总预算{' '}
              {formatCurrency(wallet.projectTotalBudget)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">可支配合计</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{formatCurrency(wallet.accountTotalAvailable)}</p>
            <p className="mt-1 text-xs text-muted-foreground">账户余额 + 各项目可用预算</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">充值</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button type="button" asChild>
            <a
              href={rechargeUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('budget_recharge_click')}
            >
              前往充值
            </a>
          </Button>
          <Button type="button" variant="outline" onClick={() => void mockRecharge()}>
            演示：模拟充值到账 (+¥1,000)
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">各品牌预算</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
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
              {wallet.brands.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    暂无品牌，
                    <Link to="/publisher/brands/create" className="mx-1 text-primary">
                      创建品牌
                    </Link>
                  </TableCell>
                </TableRow>
              ) : (
                wallet.brands.map((b) => (
                  <TableRow key={b.brandId}>
                    <TableCell className="font-medium">
                      <Link to={`/publisher/brands/${b.brandId}/edit`} className="hover:text-primary">
                        {b.brandName}
                      </Link>
                    </TableCell>
                    <TableCell>{b.projectCount}</TableCell>
                    <TableCell>{formatCurrency(b.totalBudget)}</TableCell>
                    <TableCell>{formatCurrency(b.frozenBudget)}</TableCell>
                    <TableCell className="font-medium text-primary">
                      {formatCurrency(b.availableBudget)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={b.status === 'active' ? 'success' : 'secondary'}>
                        {b.status === 'active' ? '启用' : '已归档'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">资金流水</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>时间</TableHead>
                <TableHead>类型</TableHead>
                <TableHead>变动</TableHead>
                <TableHead>余额</TableHead>
                <TableHead>说明</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {wallet.ledger.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="text-muted-foreground">
                    {new Date(e.createdAt).toLocaleString('zh-CN')}
                  </TableCell>
                  <TableCell>
                    {e.type === 'recharge'
                      ? '充值'
                      : e.type === 'allocate'
                        ? '划拨'
                        : e.type === 'refund'
                          ? '退回'
                          : '同步'}
                  </TableCell>
                  <TableCell>
                    {e.amount > 0 ? `+${formatCurrency(e.amount)}` : formatCurrency(e.amount)}
                  </TableCell>
                  <TableCell>{formatCurrency(e.balanceAfter)}</TableCell>
                  <TableCell>{e.remark}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
