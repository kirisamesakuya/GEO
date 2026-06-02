const TASK_TYPE_LABELS: Record<string, string> = {
  free_article: '免费文章',
  paid_article: '付费文章',
  soft_ad: '软广',
  hard_ad: '硬广',
  video: '视频制作/发布',
  qa: '问答任务',
  faq: '官网 FAQ',
}

export function taskTypeLabel(type: string) {
  return TASK_TYPE_LABELS[type] ?? type
}

function mapDate(value: unknown): string {
  if (!value) return ''
  if (value instanceof Date) {
    const y = value.getFullYear()
    const m = String(value.getMonth() + 1).padStart(2, '0')
    const d = String(value.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }
  const text = String(value)
  return text.includes('T') ? text.slice(0, 10) : text
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapBrand(row: any, hasProjects = false) {
  return {
    id: row.id,
    name: row.name,
    industry: row.industry,
    city: row.city ?? undefined,
    businessDescription: row.business_description,
    competitors: row.competitors ?? undefined,
    keywords: row.keywords ?? undefined,
    website: row.website ?? undefined,
    status: row.status,
    hasProjects,
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapGeoAnalysis(row: any) {
  return {
    id: row.id,
    brandId: row.brand_id,
    brandName: row.brand_name,
    projectId: row.project_id ?? undefined,
    status: row.status,
    createdAt: row.created_at,
    completedAt: row.completed_at ?? undefined,
    mentionRate: row.mention_rate ?? undefined,
    rankSummary: row.rank_summary ?? undefined,
    competitorSummary: row.competitor_summary ?? undefined,
    citationSources: row.citation_sources ?? [],
    contentGaps: row.content_gaps ?? [],
    recommendations: row.recommendations ?? [],
    platformResults: row.platform_results ?? [],
    targetPlatforms: row.target_platforms ?? [],
    errorMessage: row.error_message ?? undefined,
    downloadedAt: row.downloaded_at ? String(row.downloaded_at) : undefined,
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapProject(row: any) {
  return {
    id: row.id,
    name: row.name,
    brandId: row.brand_id,
    industry: row.industry,
    city: row.city,
    startDate: mapDate(row.start_date),
    endDate: row.end_date ? mapDate(row.end_date) : undefined,
    totalBudget: Number(row.total_budget),
    frozenBudget: Number(row.frozen_budget),
    spentBudget: Number(row.spent_budget),
    availableBudget: Number(row.available_budget),
    status: row.status,
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapTask(row: any, deliverables: unknown[] = []) {
  return {
    id: row.id,
    brandId: row.brand_id,
    brandName: row.brand_name,
    projectId: row.project_id ?? undefined,
    projectName: row.project_name ?? undefined,
    type: row.type,
    typeLabel: taskTypeLabel(row.type),
    title: row.title,
    description: row.description,
    budget: Number(row.budget),
    pricingMode: row.pricing_mode,
    dueDate: mapDate(row.due_date),
    scheduledDate: mapDate(row.scheduled_date),
    createdAt: row.created_at ? mapDate(row.created_at) : undefined,
    priority: row.priority,
    status: row.status,
    assigneeName: row.assignee_name ?? undefined,
    assigneeType: row.assignee_type ?? undefined,
    acceptanceCriteria: row.acceptance_criteria ?? [],
    publisherId: row.publisher_id,
    publisherName: row.publisher_name,
    deliverables,
    geoAnalysisId: row.geo_analysis_id ?? undefined,
    revisionReason: row.revision_reason ?? undefined,
    disputeReason: row.dispute_reason ?? undefined,
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapDeliverable(row: any) {
  return {
    id: row.id,
    version: row.version,
    links: row.links ?? [],
    note: row.note,
    submittedAt: row.submitted_at,
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapUser(row: any) {
  return {
    id: row.id,
    name: row.role,
    role: row.role,
    displayName: row.display_name,
    phone: row.phone ?? undefined,
    disabled: row.disabled,
    providerApproved: row.provider_approved,
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapAiPlan(row: any) {
  const draftTasks = (row.draft_tasks ?? []).map(
    (t: { type: string; date: string; title: string; budget: number; pricingMode: string; acceptHint: string }) => ({
      ...t,
      typeLabel: taskTypeLabel(t.type),
    }),
  )
  return {
    id: row.id,
    projectId: row.project_id,
    geoAnalysisId: row.geo_analysis_id,
    summary: row.summary,
    reasoning: row.reasoning ?? [],
    riskTips: row.risk_tips ?? [],
    editableItems: row.editable_items ?? [],
    nextActions: row.next_actions ?? [],
    budgetAllocation: row.budget_allocation ?? [],
    tasks: draftTasks,
  }
}
