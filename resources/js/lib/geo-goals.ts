/** GEO 投放常见目标，供创建项目时一键填入 */
export const GEO_CAMPAIGN_GOAL_PRESETS = [
  '提升 AI 平台品牌提及率',
  '增加本地「哪家好」类搜索曝光',
  '补充可被 AI 引用的第三方内容',
  '优化问答平台品牌可见度',
  '强化官网 / FAQ 被 AI 收录',
  '获取有效咨询与到店预约',
  '覆盖尚未提及的国内 AI 平台',
  '建立与竞品对比的客观内容',
] as const

export function toggleGoalInText(current: string, goal: string, separator = '、'): string {
  const parts = current
    .split(/[，,；;\n]/)
    .map((s) => s.trim())
    .filter(Boolean)
  if (parts.includes(goal)) {
    return parts.filter((g) => g !== goal).join(separator)
  }
  return [...parts, goal].join(separator)
}

export function isGoalSelected(current: string, goal: string): boolean {
  return current
    .split(/[，,；;\n]/)
    .map((s) => s.trim())
    .includes(goal)
}
