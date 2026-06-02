import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatCurrency } from '@/lib/utils'
import { useMvpData } from '@/contexts/mvp-data-context'

export default function PlatformComputePage() {
  const { computeLedger, geoAnalyses } = useMvpData()
  const insufficient = computeLedger.filter((e) => e.remark.includes('不足'))

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">算力消耗记录</h1>
      <Card>
        <CardHeader>
          <CardTitle>消耗与赠送流水</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>时间</TableHead>
                <TableHead>类型</TableHead>
                <TableHead>变动</TableHead>
                <TableHead>余额</TableHead>
                <TableHead>关联分析</TableHead>
                <TableHead>说明</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {computeLedger.map((e) => (
                <TableRow key={e.id}>
                  <TableCell>{new Date(e.createdAt).toLocaleString('zh-CN')}</TableCell>
                  <TableCell>{e.type}</TableCell>
                  <TableCell>
                    {e.amount > 0 ? `+${formatCurrency(e.amount)}` : formatCurrency(e.amount)}
                  </TableCell>
                  <TableCell>{formatCurrency(e.balanceAfter)}</TableCell>
                  <TableCell className="font-mono text-xs">{e.analysisId ?? '—'}</TableCell>
                  <TableCell>{e.remark}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>分析任务关联（{geoAnalyses.length}）</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          算力扣减记录通过 analysisId 与 GEO 分析任务关联；失败场景在正式环境需配置返还规则（待 PRD 确认）。
          {insufficient.length > 0 && (
            <p className="mt-2 text-destructive">检测到算力不足相关事件</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
