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
import { useMvpData } from '@/contexts/mvp-data-context'
import { trackEvent } from '@/lib/analytics'

export default function PublisherComputePage() {
  const { computeBalance, computeLedger, externalRechargeUrl, premiumUnlocked, mockRecharge } =
    useMvpData()

  const openRecharge = () => {
    trackEvent('recharge_click')
    window.open(externalRechargeUrl, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">算力账户</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          GEO 分析消耗外部算力平台额度；MVP 为本地 Mock 同步状态
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">剩余分析次数</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-primary">{computeBalance}</p>
            <p className="mt-1 text-xs text-muted-foreground">次 GEO 分析可用</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">外部平台</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Badge variant="success">已连接（Mock）</Badge>
            <Button type="button" className="w-full" onClick={openRecharge}>
              前往充值
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => void mockRecharge(5)}
            >
              演示：模拟充值到账 (+5)
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">说明</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>新商家注册赠送 1 次免费分析（默认 6 个 AI 平台）。</p>
            <p>
              增值平台状态：
              <Badge variant={premiumUnlocked ? 'success' : 'secondary'} className="ml-1">
                {premiumUnlocked ? '已解锁' : '未解锁'}
              </Badge>
            </p>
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
                  <TableCell>{e.amount > 0 ? `+${e.amount}` : e.amount}</TableCell>
                  <TableCell>{e.balanceAfter}</TableCell>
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
