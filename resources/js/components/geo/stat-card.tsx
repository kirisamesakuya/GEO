import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export function StatCard({
  label,
  value,
  className,
  highlight,
}: {
  label: string
  value: string | number
  className?: string
  highlight?: boolean
}) {
  return (
    <Card className={cn(highlight && 'border-primary/30 bg-accent/30', className)}>
      <CardContent className="p-4">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={cn('mt-1 text-2xl font-bold', highlight && 'text-primary')}>{value}</p>
      </CardContent>
    </Card>
  )
}
