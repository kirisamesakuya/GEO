import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { publisherActions, providerActions } from '@/lib/task-status'
import type { Task, TaskStatus } from '@/types'

const PUBLISHER_LINK_ACTIONS = new Set([
  '验收通过',
  '返回修改',
  '平台介入',
  '查看进度',
  '查看返修进度',
  '查看',
])

export function PublisherTaskActionButtons({
  task,
  onPublish,
  onWithdraw,
  onDelete,
}: {
  task: Task
  onPublish: (taskId: string) => void | Promise<void>
  onWithdraw: (taskId: string) => void | Promise<void>
  onDelete?: (taskId: string) => void | Promise<void>
}) {
  const actions = publisherActions(task.status, task.pricingMode)

  return (
    <div className="flex flex-col gap-2">
      {(task.status === 'submitted' || task.status === 'revision') && (
        <Button type="button" size="sm" variant="outline" asChild>
          <Link to={`/publisher/tasks/${task.id}`}>
            {task.status === 'revision' ? '查看返修' : '去验收'}
          </Link>
        </Button>
      )}
      {actions.map((label) => {
        if (
          (task.status === 'submitted' || task.status === 'revision') &&
          PUBLISHER_LINK_ACTIONS.has(label)
        ) {
          return null
        }
        if (task.status === 'revision' && label === '平台介入') return null
        if (label === '编辑' && task.status === 'draft') {
          return (
            <Button key={label} type="button" size="sm" variant="outline" asChild>
              <Link to={`/publisher/tasks/${task.id}/edit`}>{label}</Link>
            </Button>
          )
        }
        if (label === '删除' && task.status === 'draft' && onDelete) {
          return (
            <Button
              key={label}
              type="button"
              size="sm"
              variant="ghost"
              className="text-destructive"
              onClick={() => void onDelete(task.id)}
            >
              {label}
            </Button>
          )
        }
        if (label === '发布' && task.status === 'draft') {
          return (
            <Button key={label} type="button" size="sm" onClick={() => void onPublish(task.id)}>
              {label}
            </Button>
          )
        }
        if (label === '撤回' && task.status === 'open') {
          return (
            <Button
              key={label}
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void onWithdraw(task.id)}
            >
              {label}
            </Button>
          )
        }
        if (PUBLISHER_LINK_ACTIONS.has(label)) {
          return (
            <Button key={label} type="button" size="sm" variant="outline" asChild>
              <Link to={`/publisher/tasks/${task.id}`}>{label}</Link>
            </Button>
          )
        }
        return null
      })}
    </div>
  )
}

const MARKETPLACE_ACTIONS = new Set(['立即接单', '提交报价'])

export function ProviderMarketplaceActionButtons({
  task,
  busy,
  onAction,
}: {
  task: Task
  busy: boolean
  onAction: (action: string, task: Task) => void | Promise<void>
}) {
  const actions = providerActions(task.status, task.pricingMode).filter((a) =>
    MARKETPLACE_ACTIONS.has(a),
  )

  if (actions.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        {task.status === 'quoted'
          ? '您已报价或等待商家选择，请留意通知'
          : '当前状态不可在此操作'}
        <Link to="/provider/orders" className="ml-1 text-primary hover:underline">
          我的订单
        </Link>
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      {actions.map((action) => (
        <Button
          key={action}
          type="button"
          className="w-full"
          disabled={busy}
          onClick={() => void onAction(action, task)}
        >
          {action}
        </Button>
      ))}
    </div>
  )
}

const ORDER_ACTIONS = new Set(['开始制作', '提交交付物'])

export function ProviderOrderActionButtons({
  task,
  busy,
  onStart,
  onDeliver,
}: {
  task: Task
  busy: boolean
  onStart: (taskId: string) => void | Promise<void>
  onDeliver: (task: Task) => void
}) {
  const actions = providerActions(task.status, task.pricingMode).filter((a) =>
    ORDER_ACTIONS.has(a),
  )

  return (
    <>
      {actions.map((action) => {
        if (action === '开始制作') {
          return (
            <Button
              key={action}
              type="button"
              size="sm"
              disabled={busy}
              onClick={() => void onStart(task.id)}
            >
              {action}
            </Button>
          )
        }
        if (action === '提交交付物') {
          return (
            <Button
              key={action}
              type="button"
              size="sm"
              disabled={busy}
              onClick={() => onDeliver(task)}
            >
              {action}
            </Button>
          )
        }
        return null
      })}
    </>
  )
}

export function providerOrderStatuses(): TaskStatus[] {
  return ['assigned', 'delivering', 'submitted', 'revision']
}
