/** GEO 分析目标 AI 平台（Mock 配置） */

export type GeoAiPlatformTier = 'default' | 'premium'

export interface GeoAiPlatform {
  id: string
  name: string
  tier: GeoAiPlatformTier
}

/** 免费赠送的 1 次算力默认覆盖的 6 个平台 */
export const DEFAULT_AI_PLATFORMS: GeoAiPlatform[] = [
  { id: 'doubao', name: '豆包', tier: 'default' },
  { id: 'kimi', name: 'Kimi', tier: 'default' },
  { id: 'deepseek', name: 'DeepSeek', tier: 'default' },
  { id: 'qwen', name: '通义千问', tier: 'default' },
  { id: 'ernie', name: '文心一言', tier: 'default' },
  { id: 'yuanbao', name: '腾讯元宝', tier: 'default' },
]

/** 充值解锁后可额外勾选 */
export const PREMIUM_AI_PLATFORMS: GeoAiPlatform[] = [
  { id: 'chatgpt', name: 'ChatGPT', tier: 'premium' },
  { id: 'claude', name: 'Claude', tier: 'premium' },
  { id: 'perplexity', name: 'Perplexity', tier: 'premium' },
  { id: 'spark', name: '讯飞星火', tier: 'premium' },
]

export const ALL_AI_PLATFORMS = [...DEFAULT_AI_PLATFORMS, ...PREMIUM_AI_PLATFORMS]

/** Agent云 同步扣费：国内 6 平台完整分析基准价（元） */
export const GEO_ANALYSIS_BASE_COST_YUAN = 48
/** 每增选一个增值 AI 平台额外费用（元） */
export const GEO_ANALYSIS_PREMIUM_PLATFORM_COST_YUAN = 12

export function estimateAnalysisCostYuan(platformIds: string[]): number {
  const premiumCount = platformIds.filter((id) => platformById(id)?.tier === 'premium').length
  if (premiumCount === 0) return GEO_ANALYSIS_BASE_COST_YUAN
  return GEO_ANALYSIS_BASE_COST_YUAN + premiumCount * GEO_ANALYSIS_PREMIUM_PLATFORM_COST_YUAN
}

export function platformById(id: string): GeoAiPlatform | undefined {
  return ALL_AI_PLATFORMS.find((p) => p.id === id)
}

export function defaultPlatformIds(): string[] {
  return DEFAULT_AI_PLATFORMS.map((p) => p.id)
}

export function validateTargetPlatforms(
  targetPlatforms: string[] | undefined,
  premiumUnlocked: boolean,
): { ok: true; ids: string[]; cost: number; names: string[] } | { ok: false; error: string } {
  const ids = (targetPlatforms?.length ? targetPlatforms : defaultPlatformIds()).filter(Boolean)
  if (ids.length === 0) {
    return { ok: false, error: '请至少选择一个 AI 平台' }
  }

  const unknown = ids.filter((id) => !platformById(id))
  if (unknown.length > 0) {
    return { ok: false, error: `未知平台：${unknown.join(', ')}` }
  }

  const premiumIds = ids.filter((id) => platformById(id)?.tier === 'premium')
  const defaultIds = ids.filter((id) => platformById(id)?.tier === 'default')

  if (premiumIds.length > 0 && !premiumUnlocked) {
    return {
      ok: false,
      error: '免费赠送算力仅支持默认 6 个 AI 平台，充值后可勾选更多平台',
    }
  }

  if (!premiumUnlocked && defaultIds.length > DEFAULT_AI_PLATFORMS.length) {
    return { ok: false, error: '免费算力最多选择 6 个默认平台' }
  }

  if (!premiumUnlocked) {
    const invalidDefault = defaultIds.filter(
      (id) => !DEFAULT_AI_PLATFORMS.some((p) => p.id === id),
    )
    if (invalidDefault.length > 0) {
      return { ok: false, error: '免费算力不可选择增值 AI 平台' }
    }
  }

  const cost = estimateAnalysisCostYuan(ids)
  const names = ids.map((id) => platformById(id)!.name)

  return { ok: true, ids, cost, names }
}

export function mockPlatformResults(platformIds: string[]) {
  return platformIds.map((id, i) => {
    const name = platformById(id)?.name ?? id
    const mentioned = Math.random() > 0.35
    return {
      platform: name,
      mentioned,
      rank: mentioned ? `第${3 + (i % 4)}位` : undefined,
    }
  })
}
