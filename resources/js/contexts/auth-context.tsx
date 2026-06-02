import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { api, setApiUserId } from '@/api/client'
import { trackEvent } from '@/lib/analytics'
import type { User, UserRole } from '@/types'

interface AuthContextValue {
  user: User
  isAuthenticated: boolean
  login: (
    phone: string,
    role: UserRole,
    options?: { displayName?: string; password?: string; usePassword?: boolean },
  ) => Promise<void>
  refreshSession: () => Promise<void>
  logout: () => void
  switchRole: (role: UserRole) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

const GUEST: User = {
  id: 'guest',
  name: 'guest',
  role: 'publisher',
  displayName: '未登录',
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User>(() => {
    try {
      const raw = localStorage.getItem('geo_mvp_session')
      if (raw) {
        const u = JSON.parse(raw) as User
        setApiUserId(u.id)
        return u
      }
    } catch {
      /* ignore */
    }
    return GUEST
  })

  const persist = useCallback((next: User | null) => {
    if (next) {
      localStorage.setItem('geo_mvp_session', JSON.stringify(next))
      setApiUserId(next.id)
    } else {
      localStorage.removeItem('geo_mvp_session')
      setApiUserId(null)
    }
  }, [])

  const login = useCallback(
    async (
      phone: string,
      role: UserRole,
      options?: { displayName?: string; password?: string; usePassword?: boolean },
    ) => {
      const { user: next, isNew } = await api.post<{ user: User; isNew: boolean }>('/auth/login', {
        phone,
        role,
        displayName: options?.displayName,
        password: options?.password,
        usePassword: options?.usePassword,
      })
      if (isNew && role === 'publisher') {
        trackEvent('publisher_register', { user_id: next.id })
        try {
          await api.post('/compute/grant-welcome')
          trackEvent('compute_grant', { user_id: next.id })
        } catch {
          /* seed may already have grant */
        }
      }
      if (role === 'publisher') trackEvent('publisher_login', { user_id: next.id })
      if (role === 'provider') {
        if (isNew) trackEvent('provider_register', { user_id: next.id })
        trackEvent('provider_login', { user_id: next.id })
      }
      setUser(next)
      persist(next)
    },
    [persist],
  )

  const refreshSession = useCallback(async () => {
    if (user.id === 'guest') return
    const { user: next } = await api.get<{ user: User }>('/auth/me')
    setUser(next)
    persist(next)
  }, [user.id, persist])

  const logout = useCallback(() => {
    setUser(GUEST)
    persist(null)
  }, [persist])

  const switchRole = useCallback(
    async (role: UserRole) => {
      const phones: Record<UserRole, string> = {
        publisher: '13800000001',
        provider: '13900000002',
        platform_admin: '13800000000',
      }
      await login(phones[role], role)
    },
    [login],
  )

  const isAuthenticated = user.id !== 'guest'

  const value = useMemo(
    () => ({
      user,
      isAuthenticated,
      login,
      refreshSession,
      logout,
      switchRole,
    }),
    [user, isAuthenticated, login, refreshSession, logout, switchRole],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
