import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { ApiError, fetchSnapshot, healthCheck, type SnapshotResponse } from '@/api/client'
import { useAuth } from '@/contexts/auth-context'
import type {
  OnboardingApplication,
  PlatformDashboard,
  PlatformPublisherAccount,
  Project,
  PublisherWalletSummary,
  Quote,
  Task,
  User,
} from '@/types'

interface MockDbContextValue {
  loading: boolean
  apiOnline: boolean
  error: string | null
  externalRechargeUrl: string
  projects: Project[]
  tasks: Task[]
  marketTasks: Task[]
  quotes: Quote[]
  onboarding: OnboardingApplication[]
  dashboard: PlatformDashboard
  publishers: User[]
  publisherWallet?: PublisherWalletSummary
  publisherAccounts: PlatformPublisherAccount[]
  refetch: () => Promise<void>
  getProject: (id: string) => Project | undefined
  getTask: (id: string) => Task | undefined
  getTasksByProject: (projectId: string) => Task[]
}

const emptyDashboard: PlatformDashboard = {
  open: 0,
  delivering: 0,
  submitted: 0,
  revision: 0,
  dispute: 0,
  inProgressTotal: 0,
  pendingOnboarding: 0,
}

const MockDbContext = createContext<MockDbContextValue | null>(null)

export function MockDbProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated } = useAuth()
  const [loading, setLoading] = useState(true)
  const [apiOnline, setApiOnline] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [snapshot, setSnapshot] = useState<SnapshotResponse | null>(null)

  const load = useCallback(async () => {
    if (!isAuthenticated || user.id === 'guest') {
      setSnapshot(null)
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      await healthCheck()
      setApiOnline(true)
      const data = await fetchSnapshot()
      setSnapshot(data)
    } catch (e) {
      setApiOnline(false)
      if (e instanceof ApiError) {
        setError(e.message)
      } else {
        setError('无法连接 MOCK 数据库 API，请启动 Docker：npm run mock:up')
      }
    } finally {
      setLoading(false)
    }
  }, [isAuthenticated, user.id])

  useEffect(() => {
    void load()
  }, [load, user.id, user.role])

  const projects = snapshot?.projects ?? []
  const tasks = snapshot?.tasks ?? []
  const marketTasks = snapshot?.marketTasks ?? tasks.filter((t) => t.status === 'open' || t.status === 'quoted')

  const value = useMemo<MockDbContextValue>(
    () => ({
      loading,
      apiOnline,
      error,
      externalRechargeUrl:
        snapshot?.config?.external_recharge_url ?? 'https://www.agentsyun.com/hub/wallet',
      projects,
      tasks,
      marketTasks,
      quotes: snapshot?.quotes ?? [],
      onboarding: snapshot?.onboarding ?? [],
      dashboard: snapshot?.dashboard ?? emptyDashboard,
      publishers: snapshot?.publishers ?? [],
      publisherWallet: snapshot?.wallet,
      publisherAccounts: snapshot?.publisherAccounts ?? [],
      refetch: load,
      getProject: (id) => projects.find((p) => p.id === id),
      getTask: (id) => tasks.find((t) => t.id === id) ?? marketTasks.find((t) => t.id === id),
      getTasksByProject: (projectId) => tasks.filter((t) => t.projectId === projectId),
    }),
    [loading, apiOnline, error, snapshot, projects, tasks, marketTasks, load],
  )

  return <MockDbContext.Provider value={value}>{children}</MockDbContext.Provider>
}

export function useMockDb() {
  const ctx = useContext(MockDbContext)
  if (!ctx) throw new Error('useMockDb must be used within MockDbProvider')
  return ctx
}
