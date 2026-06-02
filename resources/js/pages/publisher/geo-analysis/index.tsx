import { useEffect, useMemo, useState } from 'react'
import { estimateAnalysisCostYuan } from '@/lib/geo-analysis-pricing'
import { formatCurrency } from '@/lib/utils'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useMvpData } from '@/contexts/mvp-data-context'
import { useMockDb } from '@/contexts/mock-db-context'
import type { GeoAiPlatform, GeoAnalysisStatus } from '@/types'

const STATUS_LABEL: Record<GeoAnalysisStatus, string> = {
  pending: '排队中',
  running: '分析中',
  success: '成功',
  failed: '失败',
  partial_success: '部分成功',
}

function PlatformCheckbox({
  platform,
  checked,
  disabled,
  onChange,
}: {
  platform: GeoAiPlatform
  checked: boolean
  disabled: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm ${
        disabled ? 'cursor-not-allowed opacity-50' : 'hover:bg-accent/50'
      } ${checked ? 'border-primary bg-accent/30' : ''}`}
    >
      <input
        type="checkbox"
        className="h-4 w-4"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>{platform.name}</span>
      {platform.tier === 'premium' && (
        <Badge variant="secondary" className="text-[10px]">
          增值
        </Badge>
      )}
    </label>
  )
}

export default function PublisherGeoAnalysisPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { projects, getProject } = useMockDb()
  const {
    activeBrands,
    geoAnalyses,
    computeBalance,
    defaultPlatforms,
    startGeoAnalysis,
  } = useMvpData()
  const [brandId, setBrandId] = useState(params.get('brandId') ?? activeBrands[0]?.id ?? '')
  const seedKeywords = params.get('seedKeywords') ?? ''
  const [projectId, setProjectId] = useState<string>('none')
  const [selected, setSelected] = useState<string[]>([])
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (defaultPlatforms.length > 0 && selected.length === 0) {
      setSelected(defaultPlatforms.map((p) => p.id))
    }
  }, [defaultPlatforms, selected.length])

  const estimatedCost = useMemo(() => {
    if (selected.length === 0) return 0
    return estimateAnalysisCostYuan(selected, [])
  }, [selected])

  const platformName = (id: string) =>
    defaultPlatforms.find((p) => p.id === id)?.name ?? id

  const runAnalysis = async () => {
    setMessage('')
    if (selected.length === 0) {
      setMessage('请至少选择一个 AI 平台')
      return
    }
    const result = await startGeoAnalysis(
      brandId,
      projectId === 'none' ? undefined : projectId,
      selected,
    )
    if ('error' in result) {
      setMessage(result.error)
      return
    }
    navigate(`/publisher/geo-analysis/${result.id}`)
  }

  const togglePlatform = (id: string, on: boolean) => {
    setSelected((prev) => (on ? [...new Set([...prev, id])] : prev.filter((x) => x !== id)))
  }

  const selectAllDefault = () => {
    setSelected(defaultPlatforms.map((p) => p.id))
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">GEO 分析</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          选择要探测的 AI 平台；注册赠送的算力默认覆盖国内 6 个平台
        </p>
        {seedKeywords && (
          <p className="mt-3 text-sm text-primary/90">
            已带入关键词：{decodeURIComponent(seedKeywords)}
          </p>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>发起分析</CardTitle>
          <p className="text-sm text-muted-foreground">
            分析算力余额：
            <span className="font-semibold text-foreground">{formatCurrency(computeBalance)}</span>
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-2">
              <p className="text-sm font-medium">关联品牌 *</p>
              <Select value={brandId} onValueChange={setBrandId}>
                <SelectTrigger className="w-[220px]">
                  <SelectValue placeholder="选择品牌" />
                </SelectTrigger>
                <SelectContent>
                  {activeBrands.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">关联项目（可选）</p>
              <Select value={projectId} onValueChange={setProjectId}>
                <SelectTrigger className="w-[220px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">不关联项目</SelectItem>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium">目标 AI 平台 *</p>
              <Button type="button" variant="ghost" size="sm" onClick={selectAllDefault}>
                全选默认 6 平台
              </Button>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">默认 6 平台完整分析按 ¥48 计费（Agent云 扣费）</p>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {defaultPlatforms.map((p) => (
                  <PlatformCheckbox
                    key={p.id}
                    platform={p}
                    checked={selected.includes(p.id)}
                    disabled={false}
                    onChange={(on) => togglePlatform(p.id, on)}
                  />
                ))}
              </div>
            </div>
            <p className="text-sm">
              已选 {selected.length} 个平台
              {selected.length > 0 && (
                <span className="text-muted-foreground">
                  ：{selected.map(platformName).join('、')}
                </span>
              )}
              {estimatedCost > 0 && (
                <span className="ml-2 font-medium text-primary">
                  预计消耗 {formatCurrency(estimatedCost)}
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={() => void runAnalysis()}
              disabled={!brandId || selected.length === 0 || computeBalance < estimatedCost}
            >
              开始 GEO 分析
            </Button>
            {computeBalance < estimatedCost && (
              <Button variant="outline" asChild>
                <Link to="/publisher/account?tab=analysis">算力不足 · 去充值</Link>
              </Button>
            )}
          </div>
          {message && <p className="text-sm text-destructive">{message}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>分析记录</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>品牌</TableHead>
                <TableHead>项目</TableHead>
                <TableHead>平台数</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>时间</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {geoAnalyses.map((a) => (
                <TableRow key={a.id}>
                  <TableCell>{a.brandName}</TableCell>
                  <TableCell>
                    {a.projectId ? getProject(a.projectId)?.name ?? a.projectId : '—'}
                  </TableCell>
                  <TableCell>
                    {a.targetPlatforms?.length ?? a.platformResults?.length ?? '—'}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        a.status === 'success' || a.status === 'partial_success'
                          ? 'success'
                          : a.status === 'running'
                            ? 'info'
                            : a.status === 'failed'
                              ? 'danger'
                              : 'secondary'
                      }
                    >
                      {STATUS_LABEL[a.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(a.createdAt).toLocaleString('zh-CN')}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="link" size="sm" asChild>
                      <Link to={`/publisher/geo-analysis/${a.id}`}>查看</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
