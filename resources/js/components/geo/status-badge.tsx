import { Badge } from '@/components/ui/badge'
import { statusLabel, statusTone } from '@/lib/task-status'
import type { TaskStatus, UserRole } from '@/types'

const toneMap = {
  default: 'secondary' as const,
  warning: 'warning' as const,
  success: 'success' as const,
  danger: 'danger' as const,
  info: 'info' as const,
}

export function StatusBadge({
  status,
  role,
}: {
  status: TaskStatus
  role: UserRole
}) {
  return (
    <Badge variant={toneMap[statusTone(status)]}>
      {statusLabel(status, role)}
    </Badge>
  )
}
