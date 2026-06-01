import type { ReactNode } from 'react'
import { AuthProvider } from '@/contexts/auth-context'
import { MockDbProvider } from '@/contexts/mock-db-context'
import { MvpDataProvider } from '@/contexts/mvp-data-context'

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <MockDbProvider>
        <MvpDataProvider>{children}</MvpDataProvider>
      </MockDbProvider>
    </AuthProvider>
  )
}
