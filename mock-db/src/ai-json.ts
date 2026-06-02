/** 从模型回复中提取 JSON 对象 */
export function parseJsonFromModel<T>(raw: string): T {
  const trimmed = raw.trim()
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const candidate = fence?.[1]?.trim() ?? trimmed
  const start = candidate.indexOf('{')
  const end = candidate.lastIndexOf('}')
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('模型未返回有效 JSON')
  }
  return JSON.parse(candidate.slice(start, end + 1)) as T
}
