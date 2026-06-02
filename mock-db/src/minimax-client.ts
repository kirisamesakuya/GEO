/** MiniMax OpenAI-compatible API（密钥仅从环境变量读取，勿写入代码库） */

const DEFAULT_BASE = 'https://api.minimaxi.com/v1'
/** 项目统一使用 MiniMax M3（OpenAI 兼容 Chat Completions） */
const DEFAULT_MODEL = 'MiniMax-M3'

export function isMinimaxEnabled(): boolean {
  const key = process.env.MINIMAX_API_KEY?.trim()
  return Boolean(key && key.length > 10)
}

function baseUrl(): string {
  return (process.env.MINIMAX_BASE_URL?.trim() || DEFAULT_BASE).replace(/\/$/, '')
}

function model(): string {
  return process.env.MINIMAX_MODEL?.trim() || DEFAULT_MODEL
}

export type ChatMessage = {
  role: 'system' | 'user' | 'assistant'
  content: string
}

/** M3 可能返回思考块，剥离后再用于 JSON 解析或展示 */
export function stripMinimaxThinking(text: string): string {
  return text
    .replace(/<think>[\s\S]*?<\/redacted_thinking>/gi, '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .trim()
}

function isM3Model(name: string): boolean {
  return /m3/i.test(name)
}

export async function minimaxChat(
  messages: ChatMessage[],
  options?: { temperature?: number; maxTokens?: number },
): Promise<string> {
  const apiKey = process.env.MINIMAX_API_KEY?.trim()
  if (!apiKey) {
    throw new Error('MINIMAX_API_KEY 未配置')
  }

  const res = await fetch(`${baseUrl()}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: model(),
      messages,
      temperature: options?.temperature ?? 0.3,
      max_tokens: options?.maxTokens ?? 2048,
      ...(isM3Model(model()) ? { reasoning_split: true } : {}),
    }),
  })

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
    const errMsg =
      typeof body === 'object' && body && 'error' in body
        ? JSON.stringify((body as { error: unknown }).error)
        : text.slice(0, 200) || res.statusText
    throw new Error(`MiniMax API ${res.status}: ${errMsg}`)
  }

  const content = (body as { choices?: Array<{ message?: { content?: string } }> })?.choices?.[0]
    ?.message?.content
  const cleaned = stripMinimaxThinking(content ?? '')
  if (!cleaned) {
    throw new Error('MiniMax 返回空内容')
  }
  return cleaned
}

export function getMinimaxModel(): string {
  return model()
}
