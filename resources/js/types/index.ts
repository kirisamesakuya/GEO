export type UserRole = 'publisher' | 'provider' | 'platform_admin'

export type TaskStatus =
  | 'draft'
  | 'generating'
  | 'pending_confirm'
  | 'confirmed'
  | 'hermes_pending'
  | 'publishing'
  | 'published'
  | 'publish_failed'
  | 'failed'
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

export type ProviderResourceType = 'media' | 'other'

export interface ProviderResource {
  id: string
  providerId: string
  resourceType: ProviderResourceType
  /** 媒体平台（resourceType=media 时） */
  mediaPlatform?: string
  /** 媒体属性：官方、自媒体、机构等 */
  mediaAttribute?: string
  name: string
  logoUrl?: string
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
  website?: string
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
  downloadedAt?: string
}

export interface PublisherBrandBalance {
  brandId: string
  brandName: string
  status: 'active' | 'archived'
  projectCount: number
  totalBudget: number
  frozenBudget: number
  availableBudget: number
}

export interface WalletLedgerEntry {
  id: string
  type: 'recharge' | 'allocate' | 'refund' | 'sync'
  amount: number
  balanceAfter: number
  remark: string
  createdAt: string
}

export interface PublisherWalletSummary {
  walletBalance: number
  projectTotalBudget: number
  projectFrozenBudget: number
  projectAvailableBudget: number
  accountTotalAvailable: number
  brands: PublisherBrandBalance[]
  ledger: WalletLedgerEntry[]
}

/** 平台端商家汇总：投放预算与分析算力均为人民币，分属不同资金池 */
export interface PlatformPublisherAccount {
  user: User
  /** 投放账户余额（¥，本平台） */
  walletBalance: number
  /** 分析算力余额（¥，Agent云 同步） */
  computeBalance: number
  brandCount: number
  projectCount: number
  projectTotalBudget: number
  projectFrozenBudget: number
  projectAvailableBudget: number
  accountTotalAvailable: number
  brands: PublisherBrandBalance[]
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
  endDate?: string
  totalBudget: number
  frozenBudget: number
  spentBudget: number
  availableBudget: number
  status: 'draft' | 'active' | 'completed' | 'archived'
}

export type WorkItemKind = 'task' | 'geo_analysis' | 'tech_order'

export interface WorkItem {
  id: string
  kind: WorkItemKind
  kindLabel: string
  brandId: string
  brandName: string
  title: string
  status: string
  statusLabel: string
  createdAt: string
  detailUrl: string
  publisherName?: string
}

export interface Task {
  id: string
  brandId: string
  brandName: string
  projectId?: string
  projectName?: string
  type: TaskType
  typeLabel: string
  title: string
  description: string
  budget: number
  pricingMode: PricingMode
  dueDate: string
  scheduledDate: string
  createdAt?: string
  priority: 'P0' | 'P1' | 'P2'
  status: TaskStatus
  assigneeName?: string
  assigneeType?: string
  acceptanceCriteria: string[]
  publisherId: string
  publisherName: string
  deliverables?: DeliverableVersion[]
  geoAnalysisId?: string
  revisionReason?: string
  disputeReason?: string
}

export interface GeoReportBranding {
  id: string
  name: string
  logoUrl?: string
  contactInfo?: string
  footerText?: string
  watermarkText?: string
  isDefault: boolean
  status: 'active' | 'disabled'
  createdAt: string
  updatedAt: string
}

export interface GeoReportBrandingLog {
  id: string
  brandingId?: string
  brandingName?: string
  action: string
  operatorId?: string
  operatorName?: string
  detail: string
  createdAt: string
}

export interface GeoReportDownloadRecord {
  id: string
  analysisId: string
  brandName: string
  userId: string
  userName: string
  brandingId?: string
  brandingSnapshot: Record<string, unknown>
  createdAt: string
}

export interface PlatformAccount {
  id: string
  publisherId: string
  platform: string
  accountName: string
  accountLabel?: string
  status: 'active' | 'disabled'
  createdAt: string
}

export interface FreeArticleDetail {
  taskId: string
  topic: string
  keywords?: string
  style?: string
  publishPlatform: string
  publishMode: 'immediate' | 'scheduled'
  publishAt?: string
  boundAccountId?: string
  boundAccountName?: string
  boundPlatform?: string
  articleTitle?: string
  articleBody?: string
  generateError?: string
  confirmedAt?: string
}

export interface HermesPublishTask {
  id: string
  taskId: string
  accountId: string
  status: 'pending' | 'executing' | 'success' | 'failed'
  scheduledAt: string
  publishedUrl?: string
  screenshotUrl?: string
  errorMessage?: string
  errorStage?: string
  createdAt: string
  executedAt?: string
  platform?: string
  accountName?: string
  taskTitle?: string
  brandName?: string
  publisherName?: string
}

export interface HermesClient {
  id: string
  publisherId: string
  machineName: string
  status: 'online' | 'offline'
  lastSeenAt?: string
  createdAt: string
}

export interface FreeGeoArticle {
  id: string
  userId: string
  brandId?: string
  brandName: string
  industry: string
  businessDescription: string
  targetKeywords: string[]

  articleTheme?: string
  articleType: string
  articleTone?: string
  wordRange: string
  publishPlatform: string

  status: string
  generatedAt?: string
  lastEditedAt?: string
  latestVersionId?: string
  latestTitle?: string

  hermesTaskId?: string
  convertedTaskId?: string
  createdAt: string
  updatedAt: string
}

export interface FreeGeoArticleVersion {
  id: string
  articleId: string
  versionNo: number
  title: string
  summary: string
  keywords: string[]
  bodyMarkdown: string
  createdAt: string
}

export interface FreeGeoHermesTask {
  status: string
  publishedUrl?: string
  screenshotUrl?: string
  errorMessage?: string
  errorStage?: string
}

export interface FreeGeoArticleDetail {
  article: FreeGeoArticle
  versions: FreeGeoArticleVersion[]
  latest: FreeGeoArticleVersion | null
  hermesTask: FreeGeoHermesTask | null
}

export interface FreeArticleBundle {
  task: Task
  article: FreeArticleDetail
  hermesJobs: HermesPublishTask[]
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
  userId?: string
  roleType: 'publisher' | 'provider'
  displayName: string
  subjectType: string
  industryTags: string[]
  cities: string[]
  contactName: string
  contactPhone: string
  status: 'pending' | 'approved' | 'rejected' | 'need_more_info' | 'frozen'
  rejectReason?: string
  caseNote?: string
  resourceAccounts?: Array<{
    platform: string
    accountName: string
    followers?: string
    quoteRange?: string
    caseLink?: string
  }>
  serviceCapabilities?: {
    contentFormats?: string[]
    serviceIndustries?: string[]
    serviceCities?: string[]
    revisionPolicy?: string
    settlementRule?: string
  }
  pricingSchedule?: {
    basePrice?: string
    urgentSurcharge?: string
    nextAvailableDate?: string
    monthlyCapacity?: string
  }
  latestReviewAction?: string
  latestReviewReason?: string
  latestReviewOperatorName?: string
  latestReviewAt?: string
  createdAt: string
}

export interface OnboardingReviewLog {
  id: string
  applicationId: string
  action: string
  reason?: string
  operatorId?: string
  operatorName?: string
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

export type AiPlanRefineChangeCategory = 'budget' | 'schedule' | 'content' | 'channel' | 'summary'

export interface AiPlanRefineChange {
  id: string
  taskIndex?: number
  category: AiPlanRefineChangeCategory
  title: string
  description: string
  before?: string
  after: string
}

export interface AiPlanRefineProposal {
  planId: string
  headline: string
  summary: string
  rationale: string[]
  changes: AiPlanRefineChange[]
  revisedTasks: Array<{
    date: string
    type: TaskType
    title: string
    budget: number
    pricingMode: PricingMode
    acceptHint: string
  }>
  revisedSummary: string
  revisedReasoning: string[]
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
