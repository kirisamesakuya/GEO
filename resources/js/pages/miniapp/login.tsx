import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ApiError, setApiClientChannel } from '@/api/client'
import { useAuth } from '@/contexts/auth-context'
import { trackEvent } from '@/lib/analytics'

export default function MiniappLoginPage() {
  const { login, isAuthenticated, user } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const redirect = params.get('redirect') ?? '/miniapp/home'
  const [phone, setPhone] = useState('13800000001')
  const [code, setCode] = useState('123456')
  const [error, setError] = useState('')

  useEffect(() => {
    setApiClientChannel('miniapp')
    return () => setApiClientChannel(null)
  }, [])

  useEffect(() => {
    if (isAuthenticated && user.role === 'publisher') {
      navigate(redirect, { replace: true })
    }
  }, [isAuthenticated, user.role, navigate, redirect])

  const submit = async () => {
    setError('')
    if (!/^1\d{10}$/.test(phone)) {
      setError('请输入 11 位手机号')
      return
    }
    try {
      await login(phone, 'publisher')
      trackEvent('miniapp_login', { source: 'miniapp' })
      navigate(redirect, { replace: true })
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '登录失败')
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center bg-gradient-to-b from-primary/5 to-background p-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">小程序登录</CardTitle>
          <p className="text-sm text-muted-foreground">与 Web 发布端账号互通，数据实时同步</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="phone">手机号</Label>
            <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="code">验证码</Label>
            <Input id="code" value={code} onChange={(e) => setCode(e.target.value)} />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button className="w-full" onClick={() => void submit()}>
            登录
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            <Link to="/" className="text-primary hover:underline">
              返回 Web 首页
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
