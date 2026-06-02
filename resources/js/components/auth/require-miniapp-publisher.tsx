import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/auth-context'

export function RequireMiniappPublisher({ children }: { children: ReactNode }) {
  const { isAuthenticated, user } = useAuth()
  const location = useLocation()
  if (!isAuthenticated || user.role !== 'publisher') {
    return (
      <Navigate
        to={`/miniapp/login?redirect=${encodeURIComponent(location.pathname)}`}
        replace
      />
    )
  }
  return children
}
