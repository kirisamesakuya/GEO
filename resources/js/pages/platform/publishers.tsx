import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { platformApi } from '@/api/platform-api'
import { useMockDb } from '@/contexts/mock-db-context'

export default function PlatformPublishersPage() {
  const { publishers, loading, refetch } = useMockDb()
  const [busyId, setBusyId] = useState<string | null>(null)

  const toggle = async (userId: string, disabled: boolean) => {
    setBusyId(userId)
    try {
      await platformApi.setUserDisabled(userId, disabled)
      await refetch()
    } catch (e) {
      alert(e instanceof Error ? e.message : '操作失败')
    } finally {
      setBusyId(null)
    }
  }

  if (loading) return <p className="text-muted-foreground">加载商家…</p>

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">商家账号</h1>
      <Card>
        <CardHeader>
          <CardTitle>发布端用户</CardTitle>
          <p className="text-sm text-muted-foreground">禁用后该账号无法登录与发布任务（PRD §5.1）</p>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>名称</TableHead>
                <TableHead>手机号</TableHead>
                <TableHead>状态</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {publishers.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>{u.displayName}</TableCell>
                  <TableCell>{u.phone ?? '—'}</TableCell>
                  <TableCell>
                    <Badge variant={u.disabled ? 'danger' : 'success'}>
                      {u.disabled ? '已禁用' : '正常'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busyId === u.id}
                      onClick={() => void toggle(u.id, !u.disabled)}
                    >
                      {u.disabled ? '解除禁用' : '禁用账号'}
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
