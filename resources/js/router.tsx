import { createBrowserRouter, Navigate } from 'react-router-dom'
import { RequireAuth } from '@/components/auth/require-auth'
import { PortalShell, platformNav, providerNav, publisherNav } from '@/layouts/portal-shell'
import HomePage from '@/pages/home'
import AuthLoginPage from '@/pages/auth/login'
import PublisherBrandsPage from '@/pages/publisher/brands/index'
import PublisherBrandFormPage from '@/pages/publisher/brands/form'
import PublisherAccountPage from '@/pages/publisher/account/index'
import PublisherGeoAnalysisPage from '@/pages/publisher/geo-analysis/index'
import PublisherGeoReportPage from '@/pages/publisher/geo-analysis/report'
import PublisherProjectsPage from '@/pages/publisher/projects/index'
import PublisherProjectCreatePage from '@/pages/publisher/projects/create'
import PublisherWorkspacePage from '@/pages/publisher/projects/workspace'
import PublisherAiPlanPage from '@/pages/publisher/projects/ai-plan'
import PublisherDashboardPage from '@/pages/publisher/dashboard'
import PublisherTasksPage from '@/pages/publisher/tasks/index'
import PublisherTaskShowPage from '@/pages/publisher/tasks/show'
import PublisherTaskCreatePage from '@/pages/publisher/tasks/create'
import PublisherTaskEditPage from '@/pages/publisher/tasks/edit'
import FreeArticleCreatePage from '@/pages/publisher/free-articles/create'
import FreeArticleShowPage from '@/pages/publisher/free-articles/show'
import PublisherFreeGeoArticleIndexPage from '@/pages/publisher/free-geo-articles/index'
import PublisherFreeGeoArticleCreatePage from '@/pages/publisher/free-geo-articles/create'
import PublisherFreeGeoArticleShowPage from '@/pages/publisher/free-geo-articles/show'
import PublisherCreatePage from '@/pages/publisher/create'
import ProviderOnboardingPage from '@/pages/provider/onboarding'
import ProviderMarketplacePage from '@/pages/provider/marketplace'
import ProviderOrdersPage from '@/pages/provider/orders'
import ProviderResourcesPage from '@/pages/provider/resources'
import PlatformDashboardPage from '@/pages/platform/dashboard'
import PlatformOnboardingPage from '@/pages/platform/onboarding'
import PlatformOrdersPage from '@/pages/platform/orders'
import PlatformDisputesPage from '@/pages/platform/disputes'
import PlatformGeoAnalysesPage from '@/pages/platform/geo-analyses'
import PlatformComputePage from '@/pages/platform/compute'
import PlatformPublishersPage from '@/pages/platform/publishers'
import PlatformConfigPage from '@/pages/platform/config'
import PlatformWorkItemsPage from '@/pages/platform/work-items'
import PlatformHermesPage from '@/pages/platform/hermes'
import PlatformGeoReportBrandingPage from '@/pages/platform/geo-report-branding'
import PlatformWebsiteOrdersPage from '@/pages/platform/website-orders'
import PlatformFreeGeoArticlesIndexPage from '@/pages/platform/free-geo-articles/index'
import PlatformFreeGeoArticleShowPage from '@/pages/platform/free-geo-articles/show'
import PublisherWebsiteOrdersPage from '@/pages/publisher/website-orders/index'
import PublisherWebsiteOrderCreatePage from '@/pages/publisher/website-orders/create'
import PublisherWebsiteOrderShowPage from '@/pages/publisher/website-orders/show'
import { MiniappShell } from '@/layouts/miniapp-shell'
import { RequireMiniappPublisher } from '@/components/auth/require-miniapp-publisher'
import MiniappLoginPage from '@/pages/miniapp/login'
import MiniappHomePage from '@/pages/miniapp/home'
import MiniappMePage from '@/pages/miniapp/me'
import MiniappBrandEditPage from '@/pages/miniapp/brands/edit'
import MiniappArticlesPage from '@/pages/miniapp/articles/index'
import MiniappArticleCreatePage from '@/pages/miniapp/articles/create'
import MiniappArticleShowPage from '@/pages/miniapp/articles/show'
import MiniappGeoPage from '@/pages/miniapp/geo/index'
import MiniappGeoReportPage from '@/pages/miniapp/geo/report'
import MiniappOrderCreatePage from '@/pages/miniapp/orders/create'
import MiniappOrderShowPage from '@/pages/miniapp/orders/show'

export const router = createBrowserRouter([
  { path: '/', element: <HomePage /> },
  { path: '/auth/login', element: <AuthLoginPage /> },
  {
    path: '/publisher',
    element: (
      <RequireAuth>
        <PortalShell
          portalLabel="发布端"
          navItems={publisherNav}
          primaryAction={{ label: '+ 创建任务/订单', to: '/publisher/create' }}
        />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <Navigate to="/publisher/dashboard" replace /> },
      { path: 'dashboard', element: <PublisherDashboardPage /> },
      { path: 'create', element: <PublisherCreatePage /> },
      { path: 'free-articles/create', element: <FreeArticleCreatePage /> },
      { path: 'free-articles/:taskId', element: <FreeArticleShowPage /> },
      { path: 'free-geo-articles', element: <PublisherFreeGeoArticleIndexPage /> },
      { path: 'free-geo-articles/create', element: <PublisherFreeGeoArticleCreatePage /> },
      { path: 'free-geo-articles/:articleId', element: <PublisherFreeGeoArticleShowPage /> },
      { path: 'website-orders', element: <PublisherWebsiteOrdersPage /> },
      { path: 'website-orders/create', element: <PublisherWebsiteOrderCreatePage /> },
      { path: 'website-orders/:orderId', element: <PublisherWebsiteOrderShowPage /> },
      { path: 'brands', element: <PublisherBrandsPage /> },
      { path: 'brands/create', element: <PublisherBrandFormPage /> },
      { path: 'brands/:brandId/edit', element: <PublisherBrandFormPage /> },
      { path: 'account', element: <PublisherAccountPage /> },
      {
        path: 'wallet',
        element: <Navigate to="/publisher/account?tab=budget" replace />,
      },
      {
        path: 'compute',
        element: <Navigate to="/publisher/account?tab=analysis" replace />,
      },
      { path: 'geo-analysis', element: <PublisherGeoAnalysisPage /> },
      { path: 'geo-analysis/:analysisId', element: <PublisherGeoReportPage /> },
      { path: 'projects', element: <PublisherProjectsPage /> },
      { path: 'projects/create', element: <PublisherProjectCreatePage /> },
      { path: 'projects/:projectId', element: <PublisherWorkspacePage /> },
      { path: 'projects/:projectId/ai-plan', element: <PublisherAiPlanPage /> },
      { path: 'tasks', element: <PublisherTasksPage /> },
      { path: 'tasks/create', element: <PublisherTaskCreatePage /> },
      { path: 'tasks/:taskId', element: <PublisherTaskShowPage /> },
      { path: 'tasks/:taskId/edit', element: <PublisherTaskEditPage /> },
    ],
  },
  {
    path: '/provider',
    element: (
      <RequireAuth>
        <PortalShell
          portalLabel="接单端"
          navItems={[
            ...providerNav,
            { label: '入驻申请', to: '/provider/onboarding' },
          ]}
        />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <Navigate to="/provider/marketplace" replace /> },
      { path: 'marketplace', element: <ProviderMarketplacePage /> },
      { path: 'orders', element: <ProviderOrdersPage /> },
      { path: 'resources', element: <ProviderResourcesPage /> },
      { path: 'onboarding', element: <ProviderOnboardingPage /> },
    ],
  },
  {
    path: '/platform',
    element: (
      <RequireAuth>
        <PortalShell portalLabel="平台端" navItems={platformNav} />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <Navigate to="/platform/dashboard" replace /> },
      { path: 'dashboard', element: <PlatformDashboardPage /> },
      { path: 'work-items', element: <PlatformWorkItemsPage /> },
      { path: 'free-geo-articles', element: <PlatformFreeGeoArticlesIndexPage /> },
      { path: 'free-geo-articles/:articleId', element: <PlatformFreeGeoArticleShowPage /> },
      { path: 'hermes', element: <PlatformHermesPage /> },
      { path: 'geo-report-branding', element: <PlatformGeoReportBrandingPage /> },
      { path: 'website-orders', element: <PlatformWebsiteOrdersPage /> },
      { path: 'publishers', element: <PlatformPublishersPage /> },
      { path: 'geo-analyses', element: <PlatformGeoAnalysesPage /> },
      { path: 'compute', element: <PlatformComputePage /> },
      { path: 'onboarding', element: <PlatformOnboardingPage /> },
      { path: 'orders', element: <PlatformOrdersPage /> },
      { path: 'disputes', element: <PlatformDisputesPage /> },
      { path: 'config', element: <PlatformConfigPage /> },
    ],
  },
  { path: '/miniapp/login', element: <MiniappLoginPage /> },
  {
    path: '/miniapp',
    element: (
      <RequireMiniappPublisher>
        <MiniappShell />
      </RequireMiniappPublisher>
    ),
    children: [
      { index: true, element: <Navigate to="/miniapp/home" replace /> },
      { path: 'home', element: <MiniappHomePage /> },
      { path: 'me', element: <MiniappMePage /> },
      { path: 'brands/:brandId', element: <MiniappBrandEditPage /> },
      { path: 'articles', element: <MiniappArticlesPage /> },
      { path: 'articles/create', element: <MiniappArticleCreatePage /> },
      { path: 'articles/:taskId', element: <MiniappArticleShowPage /> },
      { path: 'geo', element: <MiniappGeoPage /> },
      { path: 'geo/:analysisId', element: <MiniappGeoReportPage /> },
      { path: 'orders/create', element: <MiniappOrderCreatePage /> },
      { path: 'orders/:orderId', element: <MiniappOrderShowPage /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
