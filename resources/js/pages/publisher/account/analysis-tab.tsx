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
import {
  GEO_ANALYSIS_BASE_COST_YUAN,
  GEO_ANALYSIS_PREMIUM_PLATFORM_COST_YUAN,
} from '@/lib/geo-analysis-pricing'
import { formatCurrency } from '@/lib/utils'
import { useMvpData } from '@/contexts/mvp-data-context'
import { trackEvent } from '@/lib/analytics'

const AGENTSYUN_WALLET_URL = 'https://www.agentsyun.com/hub/wallet'

export function PublisherAnalysisTab() {
  const {
    computeBalance,
    computeLedger,
    externalRechargeUrl,
    premiumUnlocked,
    mockRecharge,
    defaultPlatforms,
  } = useMvpData()

  const rechargeUrl = externalRechargeUrl.includes('example.com')
    ? AGENTSYUN_WALLET_URL
    : externalRechargeUrl
  const platformLabel = defaultPlatforms.map((p) => p.name).join('、')

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">算力余额</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-primary">{formatCurrency(computeBalance)}</p>
            <p className="mt-2 text-sm text-muted-foreground">
              约 {Math.floor(computeBalance / GEO_ANALYSIS_BASE_COST_YUAN)} 次标准分析（6 平台）
              {platformLabel ? `：${platformLabel}` : ''}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              单次约 {formatCurrency(GEO_ANALYSIS_BASE_COST_YUAN)}，增值平台 +
              {formatCurrency(GEO_ANALYSIS_PREMIUM_PLATFORM_COST_YUAN)}/个 ·{' '}
              <Badge variant={premiumUnlocked ? 'success' : 'secondary'} className="ml-1">
                {premiumUnlocked ? '已解锁' : '未解锁'}
              </Badge>
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Agent云 充值</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Badge variant="success">已连接</Badge>
            <p className="text-xs text-muted-foreground">
              分析算力在 Agent云 充值后同步至本页余额
            </p>
            <Button type="button" className="w-full" asChild>
              <a
                href={rechargeUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('recharge_click')}
              >
                前往充值
              </a>
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => void mockRecharge(500)}
            >
              演示：模拟同步到账 (+¥500)
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>消耗记录</CardTitle>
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
              {computeLedger.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="text-muted-foreground">
                    {new Date(e.createdAt).toLocaleString('zh-CN')}
                  </TableCell>
                  <TableCell>
                    {e.type === 'grant' ? '赠送' : e.type === 'consume' ? '消耗' : '同步'}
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
