import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useMvpData } from '@/contexts/mvp-data-context'

export default function PublisherBrandsPage() {
  const { activeBrands, archiveBrand } = useMvpData()

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">品牌管理</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            品牌是 GEO 分析的核心对象；名称、行业、主营业务完善后方可发起分析
          </p>
        </div>
        <Button asChild>
          <Link to="/publisher/brands/create">新增品牌</Link>
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>我的品牌</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>品牌名称</TableHead>
                <TableHead>行业</TableHead>
                <TableHead>城市</TableHead>
                <TableHead>主营业务</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activeBrands.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    暂无品牌，请先创建
                  </TableCell>
                </TableRow>
              ) : (
                activeBrands.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="font-medium">{b.name}</TableCell>
                    <TableCell>{b.industry}</TableCell>
                    <TableCell>{b.city ?? '—'}</TableCell>
                    <TableCell className="max-w-xs truncate">{b.businessDescription}</TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button variant="link" size="sm" asChild>
                        <Link to={`/publisher/brands/${b.id}/edit`}>编辑</Link>
                      </Button>
                      <Button variant="link" size="sm" asChild>
                        <Link to={`/publisher/geo-analysis?brandId=${b.id}`}>GEO 分析</Link>
                      </Button>
                      {!b.hasProjects && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => archiveBrand(b.id)}
                        >
                          归档
                        </Button>
                      )}
                      {b.hasProjects && (
                        <Badge variant="secondary">已关联项目</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
