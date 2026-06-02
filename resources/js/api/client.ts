function resolveApiBase(): string {
  const raw = import.meta.env.VITE_MOCK_API_URL as string | undefined
  if (!raw?.trim()) {
    return '/api'
  }
  const trimmed = raw.replace(/\/+$/, '')
  if (trimmed.endsWith('/api')) {
    return trimmed
  }
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return `${trimmed}/api`
  }
  return trimmed
}

const API_BASE = resolveApiBase()

let currentUserId: string | null = null
let clientChannel: string | null = null

export function setApiUserId(userId: string | null) {
  currentUserId = userId
}

export function setApiClientChannel(channel: string | null) {
  clientChannel = channel
}

export function getApiUserId() {
  return currentUserId
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public body?: unknown,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init?.headers as Record<string, string> | undefined),
  }
  if (currentUserId) headers['X-User-Id'] = currentUserId
  if (clientChannel) headers['X-Client-Channel'] = clientChannel

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers })
  const text = await res.text()
  let body: unknown = null
  if (text) {
    try {
      body = JSON.parse(text)
    } catch {
      body = text
    }
  }
  if (!res.ok) {
    const msg =
      typeof body === 'object' && body && 'error' in body
        ? String((body as { error: string }).error)
        : res.statusText
    throw new ApiError(msg, res.status, body)
  }
  return body as T
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, data?: unknown) =>
    request<T>(path, { method: 'POST', body: data ? JSON.stringify(data) : undefined }),
  patch: <T>(path: string, data?: unknown) =>
    request<T>(path, { method: 'PATCH', body: data ? JSON.stringify(data) : undefined }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
}

export interface SnapshotResponse {
  user: import('@/types').User
  config: Record<string, string>
  brands: import('@/types').Brand[]
  activeBrands: import('@/types').Brand[]
  projects: import('@/types').Project[]
  tasks: import('@/types').Task[]
  marketTasks?: import('@/types').Task[]
  geoAnalyses: import('@/types').GeoAnalysis[]
  computeBalance: number
  computeLedger: import('@/types').ComputeLedgerEntry[]
  quotes: import('@/types').Quote[]
  onboarding: import('@/types').OnboardingApplication[]
  dashboard: import('@/types').PlatformDashboard
  publishers?: import('@/types').User[]
  wallet?: import('@/types').PublisherWalletSummary
  publisherAccounts?: import('@/types').PlatformPublisherAccount[]
}

export function fetchSnapshot() {
  return api.get<SnapshotResponse>('/snapshot')
}

export function healthCheck() {
  return api.get<{ ok: boolean }>('/health')
}
