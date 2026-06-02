/** 各表单城市列表保证包含核心演示城市 */
const CORE_CITIES = ['南京', '杭州'] as const

export function withCoreCities(cities: string[]): string[] {
  return [...new Set([...CORE_CITIES, ...cities])]
}
