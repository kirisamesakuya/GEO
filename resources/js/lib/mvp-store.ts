import type { Brand, ComputeLedgerEntry, GeoAnalysis } from '@/types'

const KEYS = {
  brands: 'geo_mvp_brands',
  computeBalance: 'geo_mvp_compute_balance',
  computeLedger: 'geo_mvp_compute_ledger',
  geoAnalyses: 'geo_mvp_geo_analyses',
} as const

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value))
}

export function loadBrands(seed: Brand[]): Brand[] {
  const stored = readJson<Brand[] | null>(KEYS.brands, null)
  return stored ?? seed
}

export function saveBrands(brands: Brand[]) {
  writeJson(KEYS.brands, brands)
}

export function loadComputeBalance(seed: number): number {
  const v = localStorage.getItem(KEYS.computeBalance)
  if (v === null) return seed
  const n = Number(v)
  return Number.isFinite(n) ? n : seed
}

export function saveComputeBalance(balance: number) {
  localStorage.setItem(KEYS.computeBalance, String(balance))
}

export function loadComputeLedger(seed: ComputeLedgerEntry[]): ComputeLedgerEntry[] {
  const stored = readJson<ComputeLedgerEntry[] | null>(KEYS.computeLedger, null)
  return stored ?? seed
}

export function saveComputeLedger(entries: ComputeLedgerEntry[]) {
  writeJson(KEYS.computeLedger, entries)
}

export function loadGeoAnalyses(seed: GeoAnalysis[]): GeoAnalysis[] {
  const stored = readJson<GeoAnalysis[] | null>(KEYS.geoAnalyses, null)
  return stored ?? seed
}

export function saveGeoAnalyses(analyses: GeoAnalysis[]) {
  writeJson(KEYS.geoAnalyses, analyses)
}

export function resetMvpStore() {
  Object.values(KEYS).forEach((k) => localStorage.removeItem(k))
}
