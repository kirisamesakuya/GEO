import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useMvpData } from '@/contexts/mvp-data-context'
import { useMockDb } from '@/contexts/mock-db-context'

const STATUS_LABEL: Record<string, string> = {
  pending: '排队中',
  running: '分析中',
  success: '成功',
  failed: '失败',
  partial_success: '部分成功',
}

export default function PlatformGeoAnalysesPage() {
  const { geoAnalyses } = useMvpData()
  const { getProject } = useMockDb()

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">GEO 分析监控</h1>
      <Card>
        <CardHeader>
          <CardTitle>全部分析任务</CardTitle>
          <p className="text-sm text-muted-foreground">
            每次分析均有记录；失败与算力不足可在算力记录页查看
          </p>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>品牌</TableHead>
                <TableHead>项目</TableHead>
                <TableHead>平台</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>提及率</TableHead>
                <TableHead>已下载</TableHead>
                <TableHead>失败原因</TableHead>
                <TableHead>时间</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {geoAnalyses.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="font-mono text-xs">{a.id}</TableCell>
                  <TableCell>{a.brandName}</TableCell>
                  <TableCell>
                    {a.projectId ? getProject(a.projectId)?.name ?? a.projectId : '—'}
                  </TableCell>
                  <TableCell className="max-w-[140px] truncate text-xs">
                    {a.targetPlatforms?.length
                      ? a.targetPlatforms.join('、')
                      : '—'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={a.status === 'failed' ? 'danger' : 'secondary'}>
                      {STATUS_LABEL[a.status] ?? a.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{a.mentionRate != null ? `${a.mentionRate}%` : '—'}</TableCell>
                  <TableCell>{a.downloadedAt ? '是' : '—'}</TableCell>
                  <TableCell className="max-w-[200px] truncate text-xs text-muted-foreground">
                    {a.errorMessage ?? '—'}
                  </TableCell>
                  <TableCell>{new Date(a.createdAt).toLocaleString('zh-CN')}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <p className="text-sm text-muted-foreground">
        商家报告详情在发布端查看；平台端仅监控任务状态与失败原因字段。
      </p>
    </div>
  )
}
