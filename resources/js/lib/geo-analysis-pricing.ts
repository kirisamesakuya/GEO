/** 与 mock-db/src/geo-platforms.ts 计费规则保持一致（元） */
export const GEO_ANALYSIS_BASE_COST_YUAN = 48
export const GEO_ANALYSIS_PREMIUM_PLATFORM_COST_YUAN = 12

export function estimateAnalysisCostYuan(
  platformIds: string[],
  premiumPlatformIds: Set<string> | string[],
): number {
  const premiumSet =
    premiumPlatformIds instanceof Set
      ? premiumPlatformIds
      : new Set(premiumPlatformIds)
  const premiumCount = platformIds.filter((id) => premiumSet.has(id)).length
  if (premiumCount === 0) return GEO_ANALYSIS_BASE_COST_YUAN
  return GEO_ANALYSIS_BASE_COST_YUAN + premiumCount * GEO_ANALYSIS_PREMIUM_PLATFORM_COST_YUAN
}
