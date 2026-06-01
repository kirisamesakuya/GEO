import type {
  AiPlanDraft,
  Brand,
  ComputeLedgerEntry,
  GeoAnalysis,
  OnboardingApplication,
  PlatformDashboard,
  Project,
  Quote,
  Task,
  User,
} from '@/types'
import { taskTypeLabel } from '@/lib/task-types'

export const EXTERNAL_RECHARGE_URL = 'https://example.com/compute-recharge'

export const mockUsers: User[] = [
  {
    id: 'u1',
    name: 'publisher',
    role: 'publisher',
    displayName: '南京口腔诊所',
    phone: '13800000001',
  },
  {
    id: 'u2',
    name: 'provider',
    role: 'provider',
    displayName: '知乎医疗号',
    phone: '13900000002',
    providerApproved: true,
  },
  {
    id: 'u3',
    name: 'admin',
    role: 'platform_admin',
    displayName: '平台运营',
  },
]

export const mockBrands: Brand[] = [
  {
    id: 'b1',
    name: '南京某某口腔',
    industry: '医美/口腔',
    city: '南京',
    businessDescription: '牙齿矫正、种植牙、儿童齿科',
    competitors: '某连锁口腔、某本地诊所',
    keywords: '南京牙齿矫正, 种植牙哪家好',
    status: 'active',
    hasProjects: true,
  },
]

export const mockComputeLedger: ComputeLedgerEntry[] = [
  {
    id: 'cl1',
    type: 'grant',
    amount: 1,
    balanceAfter: 1,
    remark: '新商家注册赠送 GEO 分析算力',
    createdAt: '2026-06-01T09:00:00',
  },
]

export const mockGeoAnalyses: GeoAnalysis[] = [
  {
    id: 'ga-demo',
    brandId: 'b1',
    brandName: '南京某某口腔',
    projectId: 'p1',
    status: 'success',
    createdAt: '2026-06-01T10:00:00',
    completedAt: '2026-06-01T10:05:00',
    mentionRate: 42,
    rankSummary: '豆包/Kimi 本地问答中排名第 3-5 位，DeepSeek 未提及品牌全称',
    competitorSummary: '竞品 A、B 在「哪家好」类问题中出现频率更高',
    citationSources: ['知乎专栏', '大众点评', '官网 FAQ'],
    contentGaps: ['缺少价格对比类文章', '问答平台覆盖不足', '医生资质背书内容偏少'],
    recommendations: ['本周新增 2 篇本地测评软广', '补充知乎/百度知道问答', '优化官网 FAQ Schema'],
    platformResults: [
      { platform: '豆包', mentioned: true, rank: '第4位' },
      { platform: 'Kimi', mentioned: true, rank: '第3位' },
      { platform: 'DeepSeek', mentioned: false },
    ],
  },
]

export const mockProjects: Project[] = [
  {
    id: 'p1',
    name: '南京口腔 GEO 投放',
    brandId: 'b1',
    industry: '医美/口腔',
    city: '南京',
    startDate: '2026-06-01',
    endDate: '2026-06-07',
    totalBudget: 5000,
    frozenBudget: 1300,
    spentBudget: 0,
    availableBudget: 3700,
    status: 'active',
  },
  {
    id: 'p2',
    name: '云启科技 AI SaaS 推广',
    brandId: 'b1',
    industry: 'SaaS',
    city: '上海',
    startDate: '2026-06-05',
    endDate: '2026-06-20',
    totalBudget: 12000,
    frozenBudget: 3200,
    spentBudget: 1500,
    availableBudget: 7300,
    status: 'active',
  },
]

export const mockTasks: Task[] = [
  {
    id: 't1',
    projectId: 'p1',
    projectName: '南京口腔 GEO 投放',
    type: 'soft_ad',
    typeLabel: '软广',
    title: '南京牙齿矫正哪家好',
    description:
      '撰写一篇本地测评类软文，围绕相关问题进行客观分析与推荐，突出本诊所技术、医生与服务优势。',
    budget: 500,
    pricingMode: 'fixed',
    dueDate: '2026-06-03',
    scheduledDate: '2026-06-01',
    priority: 'P0',
    status: 'submitted',
    assigneeName: '知乎医疗号',
    assigneeType: '媒体号主',
    acceptanceCriteria: [
      '文章 ≥800字，结构清晰',
      '自然融入关键词和长尾词',
      '配图 ≥3张',
      '发布链接可访问',
    ],
    publisherId: 'u1',
    publisherName: '南京口腔诊所',
    deliverables: [
      {
        id: 'd1',
        version: 1,
        links: ['https://example.com/article/12345'],
        note: '已按验收标准发布',
        submittedAt: '2026-06-02T14:00:00',
      },
    ],
  },
  {
    id: 't2',
    projectId: 'p1',
    projectName: '南京口腔 GEO 投放',
    type: 'qa',
    typeLabel: '问答任务',
    title: '知乎/百度知道：矫正价格与周期',
    description: '在问答平台发布客观解答，自然提及品牌并附官网预约入口。',
    budget: 300,
    pricingMode: 'quote',
    dueDate: '2026-06-05',
    scheduledDate: '2026-06-02',
    priority: 'P1',
    status: 'delivering',
    assigneeName: '李优化',
    assigneeType: '内容创作者',
    acceptanceCriteria: ['问答链接可访问', '不少于 300 字', '无违规疗效承诺'],
    publisherId: 'u1',
    publisherName: '南京口腔诊所',
  },
  {
    id: 't3',
    projectId: 'p1',
    projectName: '南京口腔 GEO 投放',
    type: 'video',
    typeLabel: '视频制作/发布',
    title: '医生口播30秒',
    description: '短视频硬广，突出品牌与预约入口。',
    budget: 800,
    pricingMode: 'fixed',
    dueDate: '2026-06-04',
    scheduledDate: '2026-06-01',
    priority: 'P1',
    status: 'open',
    acceptanceCriteria: ['视频链接可访问', '时长约30秒', '含品牌信息'],
    publisherId: 'u1',
    publisherName: '南京口腔诊所',
  },
  {
    id: 't4',
    projectId: 'p2',
    projectName: '云启科技 AI SaaS 推广',
    type: 'paid_article',
    typeLabel: '付费文章',
    title: '企业级 AI 客服选型指南',
    description: '行业媒体付费发文，客观对比场景与 ROI。',
    budget: 1200,
    pricingMode: 'quote',
    dueDate: '2026-06-10',
    scheduledDate: '2026-06-06',
    priority: 'P0',
    status: 'dispute',
    assigneeName: 'XX传媒',
    assigneeType: '内容团队',
    acceptanceCriteria: ['媒体首发', '链接永久可访问'],
    publisherId: 'u1',
    publisherName: '云启科技',
  },
]

export const mockQuotes: Quote[] = [
  {
    id: 'q1',
    taskId: 't2',
    providerId: 'u2',
    providerName: '李优化工作室',
    amount: 280,
    deliveryDays: 3,
    message: '含一轮返修',
    status: 'pending',
  },
]

export const mockOnboarding: OnboardingApplication[] = [
  {
    id: 'o1',
    roleType: 'publisher',
    displayName: '杭州某教育机构',
    subjectType: '企业',
    industryTags: ['教育'],
    cities: ['杭州'],
    contactName: '张经理',
    contactPhone: '138****0001',
    status: 'pending',
    createdAt: '2026-05-30',
  },
  {
    id: 'o2',
    roleType: 'provider',
    displayName: '知乎医疗号-张医生',
    subjectType: 'media_owner',
    industryTags: ['医美', '口腔'],
    cities: ['南京', '上海'],
    contactName: '张医生',
    contactPhone: '139****0002',
    status: 'pending',
    createdAt: '2026-05-29',
  },
]

export const mockDashboard: PlatformDashboard = {
  open: 68,
  delivering: 128,
  submitted: 41,
  revision: 9,
  dispute: 7,
  inProgressTotal: 246,
  pendingOnboarding: 12,
}

export const mockAiPlan: AiPlanDraft = {
  id: 'ai1',
  projectId: 'p1',
  geoAnalysisId: 'ga-demo',
  summary: '基于 GEO 分析报告，已生成 7 天投放计划，共 6 个内容类任务，总预算 ¥3,800。',
  reasoning: [
    '先补问答与软广，增加第三方引用与本地口碑信号。',
    '视频任务用于强化品牌记忆与转化入口。',
  ],
  riskTips: [
    '医疗行业内容避免承诺疗效。',
    '硬广任务需要确认资质和价格表述。',
  ],
  editableItems: ['任务标题', '预算', '截止日期', '接单方筛选条件', '验收标准'],
  nextActions: ['确认并创建任务草稿', '继续让 AI 调整预算', '手动修改任务'],
  budgetAllocation: [
    { label: '文章/软广', amount: 1500 },
    { label: '问答', amount: 600 },
    { label: '视频', amount: 1200 },
    { label: '预留', amount: 500 },
  ],
  tasks: [
    {
      date: '2026-06-01',
      type: 'soft_ad',
      typeLabel: taskTypeLabel('soft_ad'),
      title: '南京牙齿矫正哪家好',
      budget: 500,
      pricingMode: 'fixed',
      acceptHint: '医美媒体',
    },
    {
      date: '2026-06-02',
      type: 'qa',
      typeLabel: taskTypeLabel('qa'),
      title: '矫正价格与周期问答',
      budget: 300,
      pricingMode: 'quote',
      acceptHint: '内容创作者',
    },
    {
      date: '2026-06-03',
      type: 'video',
      typeLabel: taskTypeLabel('video'),
      title: '医生口播30秒',
      budget: 800,
      pricingMode: 'fixed',
      acceptHint: '视频团队',
    },
  ],
}

export function getProject(id: string): Project | undefined {
  return mockProjects.find((p) => p.id === id)
}

export function getBrand(id: string): Brand | undefined {
  return mockBrands.find((b) => b.id === id)
}

export function getTasksByProject(projectId: string): Task[] {
  return mockTasks.filter((t) => t.projectId === projectId)
}

export function getTask(id: string): Task | undefined {
  return mockTasks.find((t) => t.id === id)
}

export function getMarketTasks(): Task[] {
  return mockTasks.filter((t) => t.status === 'open' || t.status === 'quoted')
}

export function getGeoAnalysis(id: string): GeoAnalysis | undefined {
  return mockGeoAnalyses.find((a) => a.id === id)
}
