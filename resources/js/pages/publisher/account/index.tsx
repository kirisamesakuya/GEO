import { useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatCurrency } from '@/lib/utils'
import { useMockDb } from '@/contexts/mock-db-context'
import { useMvpData } from '@/contexts/mvp-data-context'
import { PublisherBudgetTab } from '@/pages/publisher/account/budget-tab'
import { PublisherAnalysisTab } from '@/pages/publisher/account/analysis-tab'

export type AccountTab = 'budget' | 'analysis'

export default function PublisherAccountPage() {
  const [params, setParams] = useSearchParams()
  const tabParam = params.get('tab')
  const tab: AccountTab = tabParam === 'analysis' ? 'analysis' : 'budget'

  const { publisherWallet, loading: dbLoading, refetch } = useMockDb()
  const { computeBalance, loading: mvpLoading } = useMvpData()

  useEffect(() => {
    if (tabParam !== tab) {
      setParams({ tab }, { replace: true })
    }
  }, [tab, tabParam, setParams])

  const summary = useMemo(() => {
    const budget = publisherWallet?.accountTotalAvailable ?? 0
    return {
      budget,
      analysis: computeBalance,
    }
  }, [publisherWallet, computeBalance])

  if (dbLoading || mvpLoading || !publisherWallet) {
    return <p className="text-muted-foreground">加载账户…</p>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">账户中心</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          投放预算与 GEO 分析算力均为账户余额（¥），分账管理；下方切换类型查看明细与充值
        </p>
        <p className="mt-2 text-sm">
          投放可支配 <span className="font-semibold">{formatCurrency(summary.budget)}</span>
          <span className="mx-2 text-muted-foreground">·</span>
          分析算力 <span className="font-semibold">{formatCurrency(summary.analysis)}</span>
        </p>
      </div>

      <Tabs
        value={tab}
        onValueChange={(v) => {
          setParams({ tab: v })
          void refetch()
        }}
      >
        <TabsList>
          <TabsTrigger value="budget">投放预算</TabsTrigger>
          <TabsTrigger value="analysis">GEO 分析算力</TabsTrigger>
        </TabsList>
        <TabsContent value="budget" className="mt-6">
          <PublisherBudgetTab wallet={publisherWallet} />
        </TabsContent>
        <TabsContent value="analysis" className="mt-6">
          <PublisherAnalysisTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
