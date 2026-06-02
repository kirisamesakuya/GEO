import '../src/load-env.ts'
import { isMinimaxEnabled, minimaxChat } from '../src/minimax-client.ts'

console.log('enabled:', isMinimaxEnabled())
const reply = await minimaxChat([{ role: 'user', content: '用一句话说你好' }], { maxTokens: 64 })
console.log('reply:', reply.slice(0, 120))
