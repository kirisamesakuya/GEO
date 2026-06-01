export type UserRole = 'publisher' | 'provider' | 'platform_admin'

export type TaskStatus =
  | 'draft'
  | 'open'
  | 'quoted'
  | 'assigned'
  | 'delivering'
  | 'submitted'
  | 'revision'
  | 'accepted'
  | 'settlement'
  | 'completed'
  | 'cancelled'
  | 'dispute'

export type TaskType =
  | 'free_article'
  | 'paid_article'
  | 'soft_ad'
  | 'hard_ad'
  | 'video'
  | 'qa'
  | 'faq'

export type PricingMode = 'free' | 'fixed' | 'quote'

export type PlatformConfigCategory =
  | 'task_category'
  | 'industry'
  | 'acceptance_default'
  | 'sensitive_rule'

export interface PlatformConfigItem {
  id: string
  category: PlatformConfigCategory
  name: string
  payload: Record<string, unknown>
  status: 'active' | 'disabled'
  refCount: number
  createdAt: string
  updatedAt: string
}

export interface ConfigChangeLog {
  id: string
  configId: string
  action: string
  operatorId?: string
  detail: string
  createdAt: string
}

export interface ProviderResource {
  id: string
  providerId: string
  name: string
  url?: string
  priceRange?: string
  note?: string
  status: 'active' | 'disabled'
  createdAt: string
}

export interface User {
  id: string
  name: string
  role: UserRole
  displayName: string
  phone?: string
  disabled?: boolean
  providerApproved?: boolean
}

export interface Brand {
  id: string
  name: string
  industry: string
  city?: string
  businessDescription: string
  competitors?: string
  keywords?: string
  status: 'active' | 'archived'
  hasProjects?: boolean
}

export type GeoAnalysisStatus =
  | 'pending'
  | 'running'
  | 'success'
  | 'failed'
  | 'partial_success'

export interface GeoAiPlatform {
  id: string
  name: string
  tier: 'default' | 'premium'
}

export interface GeoAnalysis {
  id: string
  brandId: string
  brandName: string
  projectId?: string
  status: GeoAnalysisStatus
  createdAt: string
  completedAt?: string
  mentionRate?: number
  rankSummary?: string
  competitorSummary?: string
  citationSources?: string[]
  contentGaps?: string[]
  recommendations?: string[]
  platformResults?: Array<{ platform: string; mentioned: boolean; rank?: string }>
  targetPlatforms?: string[]
  errorMessage?: string
}

export interface ComputeLedgerEntry {
  id: string
  type: 'grant' | 'consume' | 'sync'
  amount: number
  balanceAfter: number
  remark: string
  createdAt: string
  analysisId?: string
}

export interface DeliverableVersion {
  id: string
  version: number
  links: string[]
  note: string
  submittedAt: string
}

export interface Project {
  id: string
  name: string
  brandId: string
  industry: string
  city: string
  startDate: string
  endDate: string
  totalBudget: number
  frozenBudget: number
  spentBudget: number
  availableBudget: number
  status: 'draft' | 'active' | 'completed' | 'archived'
}

export interface Task {
  id: string
  projectId: string
  projectName: string
  type: TaskType
  typeLabel: string
  title: string
  description: string
  budget: number
  pricingMode: PricingMode
  dueDate: string
  scheduledDate: string
  priority: 'P0' | 'P1' | 'P2'
  status: TaskStatus
  assigneeName?: string
  assigneeType?: string
  acceptanceCriteria: string[]
  publisherId: string
  publisherName: string
  deliverables?: DeliverableVersion[]
  geoAnalysisId?: string
  disputeReason?: string
}

export interface Quote {
  id: string
  taskId: string
  providerId: string
  providerName: string
  amount: number
  deliveryDays: number
  message: string
  status: 'pending' | 'accepted' | 'rejected' | 'withdrawn'
}

export interface OnboardingApplication {
  id: string
  roleType: 'publisher' | 'provider'
  displayName: string
  subjectType: string
  industryTags: string[]
  cities: string[]
  contactName: string
  contactPhone: string
  status: 'pending' | 'approved' | 'rejected' | 'need_more_info' | 'frozen'
  rejectReason?: string
  createdAt: string
}

export interface PlatformDashboard {
  open: number
  delivering: number
  submitted: number
  revision: number
  dispute: number
  inProgressTotal: number
  pendingOnboarding: number
}

export interface AiPlanDraft {
  id: string
  projectId: string
  geoAnalysisId: string
  summary: string
  reasoning: string[]
  riskTips: string[]
  editableItems: string[]
  nextActions: string[]
  tasks: Array<{
    date: string
    type: TaskType
    typeLabel: string
    title: string
    budget: number
    pricingMode: PricingMode
    acceptHint: string
  }>
  budgetAllocation: Array<{ label: string; amount: number }>
}
