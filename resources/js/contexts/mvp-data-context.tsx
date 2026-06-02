import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { api, ApiError } from '@/api/client'
import { useAuth } from '@/contexts/auth-context'
import { useMockDb } from '@/contexts/mock-db-context'
import { trackEvent } from '@/lib/analytics'
import type { Brand, ComputeLedgerEntry, GeoAiPlatform, GeoAnalysis } from '@/types'

interface MvpDataContextValue {
  brands: Brand[]
  activeBrands: Brand[]
  computeBalance: number
  premiumUnlocked: boolean
  defaultPlatforms: GeoAiPlatform[]
  premiumPlatforms: GeoAiPlatform[]
  computeLedger: ComputeLedgerEntry[]
  geoAnalyses: GeoAnalysis[]
  externalRechargeUrl: string
  loading: boolean
  grantWelcomeCompute: () => Promise<void>
  mockRecharge: (amount?: number) => Promise<void>
  upsertBrand: (brand: Brand) => Promise<void>
  archiveBrand: (id: string) => Promise<void>
  startGeoAnalysis: (
    brandId: string,
    projectId?: string,
    targetPlatforms?: string[],
  ) => Promise<GeoAnalysis | { error: string }>
  refreshGeoAnalysis: (id: string) => Promise<void>
  getBrand: (id: string) => Brand | undefined
  getGeoAnalysis: (id: string) => GeoAnalysis | undefined
  latestSuccessAnalysisForBrand: (brandId: string) => GeoAnalysis | undefined
}

const MvpDataContext = createContext<MvpDataContextValue | null>(null)

export function MvpDataProvider({ children }: { children: ReactNode }) {
  const { refetch, externalRechargeUrl } = useMockDb()
  const { isAuthenticated } = useAuth()
  const [brands, setBrands] = useState<Brand[]>([])
  const [computeBalance, setComputeBalance] = useState(0)
  const [premiumUnlocked, setPremiumUnlocked] = useState(false)
  const [defaultPlatforms, setDefaultPlatforms] = useState<GeoAiPlatform[]>([])
  const [premiumPlatforms, setPremiumPlatforms] = useState<GeoAiPlatform[]>([])
  const [computeLedger, setComputeLedger] = useState<ComputeLedgerEntry[]>([])
  const [geoAnalyses, setGeoAnalyses] = useState<GeoAnalysis[]>([])
  const [loading, setLoading] = useState(true)

  const syncFromApi = useCallback(async () => {
    if (!isAuthenticated) {
      setBrands([])
      setComputeBalance(0)
      setPremiumUnlocked(false)
      setDefaultPlatforms([])
      setPremiumPlatforms([])
      setComputeLedger([])
      setGeoAnalyses([])
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const [brandList, compute, geoList] = await Promise.all([
        api.get<Brand[]>('/brands'),
        api.get<{
          balance: number
          premiumUnlocked: boolean
          defaultPlatforms: GeoAiPlatform[]
          premiumPlatforms: GeoAiPlatform[]
          ledger: ComputeLedgerEntry[]
        }>('/compute'),
        api.get<GeoAnalysis[]>('/geo-analyses'),
      ])
      setBrands(brandList)
      setComputeBalance(compute.balance)
      setPremiumUnlocked(compute.premiumUnlocked)
      setDefaultPlatforms(compute.defaultPlatforms)
      setPremiumPlatforms(compute.premiumPlatforms)
      setComputeLedger(compute.ledger)
      setGeoAnalyses(geoList)
    } catch {
      await refetch()
    } finally {
      setLoading(false)
    }
  }, [isAuthenticated, refetch])

  useEffect(() => {
    void syncFromApi()
  }, [syncFromApi])

  const activeBrands = useMemo(
    () => brands.filter((b) => b.status === 'active'),
    [brands],
  )

  const grantWelcomeCompute = useCallback(async () => {
    try {
      await api.post<{ granted: boolean }>('/compute/grant-welcome')
      trackEvent('compute_grant', { amount: 1 })
      await syncFromApi()
      await refetch()
    } catch {
      /* already granted */
    }
  }, [syncFromApi, refetch])

  const mockRecharge = useCallback(
    async (amount = 500) => {
      await api.post('/compute/mock-recharge', { amount })
      trackEvent('recharge_click', { amount })
      await syncFromApi()
      await refetch()
    },
    [syncFromApi, refetch],
  )

  const upsertBrand = useCallback(
    async (brand: Brand) => {
      const saved = await api.post<Brand>('/brands', brand)
      trackEvent(brands.some((b) => b.id === brand.id) ? 'brand_update' : 'brand_create', {
        brand_id: saved.id,
      })
      await syncFromApi()
      await refetch()
    },
    [brands, syncFromApi, refetch],
  )

  const archiveBrand = useCallback(
    async (id: string) => {
      await api.patch(`/brands/${id}/archive`)
      trackEvent('brand_update', { brand_id: id, action: 'archive' })
      await syncFromApi()
      await refetch()
    },
    [syncFromApi, refetch],
  )

  const getBrand = useCallback((id: string) => brands.find((b) => b.id === id), [brands])

  const getGeoAnalysis = useCallback(
    (id: string) => geoAnalyses.find((a) => a.id === id),
    [geoAnalyses],
  )

  const latestSuccessAnalysisForBrand = useCallback(
    (brandId: string) =>
      geoAnalyses.find(
        (a) =>
          a.brandId === brandId &&
          (a.status === 'success' || a.status === 'partial_success'),
      ),
    [geoAnalyses],
  )

  const refreshGeoAnalysis = useCallback(
    async (id: string) => {
      try {
        const one = await api.get<GeoAnalysis>(`/geo-analyses/${id}`)
        setGeoAnalyses((prev) => {
          const idx = prev.findIndex((a) => a.id === id)
          if (idx < 0) return [one, ...prev]
          const next = [...prev]
          next[idx] = one
          return next
        })
        if (one.status !== 'running') {
          await syncFromApi()
        }
      } catch {
        await syncFromApi()
      }
    },
    [syncFromApi],
  )

  const startGeoAnalysis = useCallback(
    async (
      brandId: string,
      projectId?: string,
      targetPlatforms?: string[],
    ): Promise<GeoAnalysis | { error: string }> => {
      try {
        const running = await api.post<GeoAnalysis>('/geo-analyses', {
          brandId,
          projectId,
          targetPlatforms,
        })
        trackEvent('geo_analysis_start', {
          brand_id: brandId,
          analysis_id: running.id,
          platforms: targetPlatforms?.join(','),
        })
        setGeoAnalyses((prev) => [running, ...prev])
        await syncFromApi()
        return running
      } catch (e) {
        if (e instanceof ApiError) {
          if (e.status === 402) trackEvent('compute_insufficient', { brand_id: brandId })
          return { error: e.message }
        }
        return { error: '分析请求失败' }
      }
    },
    [syncFromApi],
  )

  const value = useMemo(
    () => ({
      brands,
      activeBrands,
      computeBalance,
      premiumUnlocked,
      defaultPlatforms,
      premiumPlatforms,
      computeLedger,
      geoAnalyses,
      externalRechargeUrl,
      loading,
      grantWelcomeCompute,
      mockRecharge,
      upsertBrand,
      archiveBrand,
      startGeoAnalysis,
      refreshGeoAnalysis,
      getBrand,
      getGeoAnalysis,
      latestSuccessAnalysisForBrand,
    }),
    [
      brands,
      activeBrands,
      computeBalance,
      premiumUnlocked,
      defaultPlatforms,
      premiumPlatforms,
      computeLedger,
      geoAnalyses,
      externalRechargeUrl,
      loading,
      grantWelcomeCompute,
      mockRecharge,
      upsertBrand,
      archiveBrand,
      startGeoAnalysis,
      refreshGeoAnalysis,
      getBrand,
      getGeoAnalysis,
      latestSuccessAnalysisForBrand,
    ],
  )

  return <MvpDataContext.Provider value={value}>{children}</MvpDataContext.Provider>
}

export function useMvpData() {
  const ctx = useContext(MvpDataContext)
  if (!ctx) throw new Error('useMvpData must be used within MvpDataProvider')
  return ctx
}
