import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useMvpData } from '@/contexts/mvp-data-context'

const STATUS_LABEL: Record<string, string> = {
  running: '分析中',
  success: '已完成',
  failed: '失败',
  partial_success: '部分成功',
}

export default function MiniappGeoPage() {
  const { geoAnalyses, startGeoAnalysis, activeBrands } = useMvpData()

  const quickStart = async () => {
    const brand = activeBrands[0]
    if (!brand) {
      alert('请先创建品牌')
      return
    }
    const result = await startGeoAnalysis(brand.id)
    if ('error' in result) {
      alert(result.error)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">GEO 分析</h2>
        <Button size="sm" onClick={() => void quickStart()}>
          <Plus className="mr-1 h-3 w-3" />
          新建
        </Button>
      </div>

      {geoAnalyses.length === 0 ? (
        <p className="text-sm text-muted-foreground">暂无分析记录</p>
      ) : (
        geoAnalyses.map((a) => (
          <Link key={a.id} to={`/miniapp/geo/${a.id}`}>
            <Card>
              <CardContent className="flex items-center justify-between p-3">
                <div>
                  <p className="font-medium">{a.brandName}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(a.createdAt).toLocaleDateString('zh-CN')}
                    {a.mentionRate != null ? ` · 提及率 ${a.mentionRate}%` : ''}
                  </p>
                </div>
                <Badge variant={a.status === 'failed' ? 'danger' : 'secondary'}>
                  {STATUS_LABEL[a.status] ?? a.status}
                </Badge>
              </CardContent>
            </Card>
          </Link>
        ))
      )}
    </div>
  )
}
