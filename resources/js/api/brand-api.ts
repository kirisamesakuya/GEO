import { api } from '@/api/client'

export interface BrandFormOptions {
  industries: string[]
  cities: string[]
}

export interface BrandAiAssistResult {
  industry: string
  city: string
  keywords: string
  competitors: string
  reasoning: string
}

export interface BrandWebsitePageSnippet {
  label: string
  snippet: string
}

export interface BrandWebsiteFetchResult {
  website: string
  name: string
  industry: string
  city: string
  businessDescription: string
  competitors: string
  keywords: string
  reasoning: string
  sources: BrandWebsitePageSnippet[]
}

export const brandApi = {
  formOptions: (industry?: string) =>
    api.get<BrandFormOptions>(
      industry
        ? `/brands/form-options?industry=${encodeURIComponent(industry)}`
        : '/brands/form-options',
    ),

  aiAssist: (body: {
    name: string
    industry?: string
    city?: string
    businessDescription?: string
    competitors?: string
  }) => api.post<BrandAiAssistResult>('/brands/ai-assist', body),

  fetchFromWebsite: (websiteUrl: string) =>
    api.post<BrandWebsiteFetchResult>('/brands/fetch-from-website', { websiteUrl }),
}
