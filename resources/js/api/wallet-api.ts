import { api } from '@/api/client'
import type { PublisherWalletSummary } from '@/types'

export const AGENTSYUN_WALLET_URL = 'https://www.agentsyun.com/hub/wallet'

export const walletApi = {
  get: () => api.get<PublisherWalletSummary>('/wallet'),
  mockRecharge: (amount = 1000) =>
    api.post<{ balance: number }>('/wallet/mock-recharge', { amount }),
}
