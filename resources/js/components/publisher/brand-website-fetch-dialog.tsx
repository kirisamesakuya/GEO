import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { BrandWebsiteFetchResult } from '@/api/brand-api'

export function BrandWebsiteFetchDialog({
  result,
  open,
  loading,
  onOpenChange,
  onApply,
}: {
  result: BrandWebsiteFetchResult | null
  open: boolean
  loading?: boolean
  onOpenChange: (open: boolean) => void
  onApply: () => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{loading ? '正在抓取官网…' : '官网信息预览'}</DialogTitle>
          <DialogDescription>
            {loading
              ? '演示环境：根据网址域名 Mock 解析首页、服务页等摘要，请稍候。'
              : '请核对以下内容，确认后再写入品牌表单（仍可手动修改）。'}
          </DialogDescription>
        </DialogHeader>

        {loading && (
          <p className="py-6 text-center text-sm text-muted-foreground">解析官网结构中…</p>
        )}

        {!loading && result && (
          <div className="space-y-4 text-sm">
            <p className="rounded-md border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              {result.reasoning}
            </p>
            <div className="space-y-2">
              <p className="font-medium">页面摘要</p>
              {result.sources.map((s) => (
                <div key={s.label} className="rounded-md border px-3 py-2">
                  <p className="text-xs font-medium text-primary">{s.label}</p>
                  <p className="mt-1 text-muted-foreground">{s.snippet}</p>
                </div>
              ))}
            </div>
            <dl className="grid gap-2 rounded-lg border p-3">
              <div>
                <dt className="text-xs text-muted-foreground">官网</dt>
                <dd className="break-all font-mono text-xs">{result.website}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">品牌名称</dt>
                <dd>{result.name}</dd>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <dt className="text-xs text-muted-foreground">行业</dt>
                  <dd>{result.industry}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">城市</dt>
                  <dd>{result.city}</dd>
                </div>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">主营业务</dt>
                <dd>{result.businessDescription}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">竞品</dt>
                <dd>{result.competitors}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">目标关键词</dt>
                <dd>{result.keywords}</dd>
              </div>
            </dl>
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button type="button" disabled={loading || !result} onClick={onApply}>
            采纳并填入表单
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
