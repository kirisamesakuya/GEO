import { AlertCircle } from 'lucide-react'

export function RevisionBanner({
  reason,
  role,
}: {
  reason: string
  role: 'publisher' | 'provider'
}) {
  return (
    <div
      className={
        role === 'publisher'
          ? 'flex gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950'
          : 'flex gap-2 rounded-md border border-orange-300 bg-orange-50 p-3 text-sm text-orange-950'
      }
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <div>
        <p className="font-medium">{role === 'publisher' ? '已要求接单方返修' : '商家要求返修'}</p>
        <p className="mt-1 text-xs leading-relaxed opacity-90">{reason}</p>
        {role === 'provider' && (
          <p className="mt-2 text-xs font-medium">请按上述说明修改后，重新提交交付物。</p>
        )}
        {role === 'publisher' && (
          <p className="mt-2 text-xs text-muted-foreground">
            接单方重新提交后将回到「待验收」，您可再次验收通过或继续返修。
          </p>
        )}
      </div>
    </div>
  )
}
