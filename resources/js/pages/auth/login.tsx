import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ApiError } from '@/api/client'
import { useAuth } from '@/contexts/auth-context'
import { roleHome } from '@/layouts/portal-shell'
import type { UserRole } from '@/types'

const DEMO_PHONES: Record<UserRole, string> = {
  publisher: '13800000001',
  provider: '13900000004',
  platform_admin: '13800000000',
}

export default function AuthLoginPage() {
  const { login, isAuthenticated, user } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const defaultRole = (params.get('role') as UserRole) || 'publisher'
  const [phone, setPhone] = useState(DEMO_PHONES[defaultRole])
  const [code, setCode] = useState('123456')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<UserRole>(defaultRole)
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [loginMethod, setLoginMethod] = useState<'sms' | 'password'>('sms')
  const [error, setError] = useState('')

  useEffect(() => {
    if (isAuthenticated && user.id !== 'guest') {
      navigate(roleHome(user.role, { providerApproved: user.providerApproved }), {
        replace: true,
      })
    }
  }, [isAuthenticated, user.id, user.role, navigate])

  useEffect(() => {
    setPhone(DEMO_PHONES[role])
  }, [role])

  const submit = async () => {
    setError('')
    if (!/^1\d{10}$/.test(phone)) {
      setError('请输入 11 位手机号')
      return
    }
    if (mode === 'login' && loginMethod === 'sms' && code.length < 4) {
      setError('请输入验证码（演示环境任意 4 位以上）')
      return
    }
    if (mode === 'login' && loginMethod === 'password' && !password) {
      setError('请输入密码（演示默认 123456）')
      return
    }
    try {
      await login(phone, role, {
        usePassword: mode === 'login' && loginMethod === 'password',
        password: loginMethod === 'password' ? password : undefined,
      })
      navigate(
        roleHome(role, {
          providerApproved: role === 'provider' ? phone === '13900000002' : undefined,
        }),
        { replace: true },
      )
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '登录失败')
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>手机号{mode === 'register' ? '注册' : '登录'}</CardTitle>
          <p className="text-sm text-muted-foreground">
            MVP 演示：验证码任意 4 位以上；密码登录默认 123456。接单端未入驻体验号{' '}
            <span className="font-mono text-foreground">13900000004</span>
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>登录端</Label>
            <Select value={role} onValueChange={(v) => setRole(v as UserRole)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="publisher">发布端（商家）</SelectItem>
                <SelectItem value="provider">接单端</SelectItem>
                <SelectItem value="platform_admin">平台端</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">手机号</Label>
            <Input
              id="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="13800000000"
            />
          </div>
          <Tabs
            value={mode}
            onValueChange={(v) => setMode(v as 'login' | 'register')}
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">验证码登录</TabsTrigger>
              <TabsTrigger value="register">注册</TabsTrigger>
            </TabsList>
            <TabsContent value="login" className="space-y-4 pt-4">
              <Tabs value={loginMethod} onValueChange={(v) => setLoginMethod(v as 'sms' | 'password')}>
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="sms">验证码</TabsTrigger>
                  <TabsTrigger value="password">密码</TabsTrigger>
                </TabsList>
                <TabsContent value="sms" className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label htmlFor="code">验证码</Label>
                    <div className="flex gap-2">
                      <Input
                        id="code"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        placeholder="123456"
                      />
                      <Button type="button" variant="outline">
                        获取验证码
                      </Button>
                    </div>
                  </div>
                </TabsContent>
                <TabsContent value="password" className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label htmlFor="pwd-login">密码</Label>
                    <Input
                      id="pwd-login"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="123456"
                    />
                  </div>
                </TabsContent>
              </Tabs>
            </TabsContent>
            <TabsContent value="register" className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="rcode">验证码</Label>
                <Input
                  id="rcode"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                发布端注册后无需审核；接单端注册后须提交入驻并通过审核方可接单。
                演示：未入驻接单端 <span className="font-mono">13900000004</span>，已入驻{' '}
                <span className="font-mono">13900000002</span>。
              </p>
            </TabsContent>
          </Tabs>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button className="w-full" onClick={submit}>
            {mode === 'register' ? '注册并进入' : '登录'}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            {mode === 'login' && loginMethod === 'password' && (
              <>
                <button
                  type="button"
                  className="text-primary hover:underline"
                  onClick={() =>
                    alert(
                      '演示环境：请使用短信验证码登录，或密码 123456。正式版将支持短信重置密码。',
                    )
                  }
                >
                  忘记密码？
                </button>
                <span className="mx-2">·</span>
              </>
            )}
            <Link to="/" className="text-primary hover:underline">
              返回首页
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
