import { createBrowserRouter, Navigate } from 'react-router-dom'
import { RequireAuth } from '@/components/auth/require-auth'
import { PortalShell, platformNav, providerNav, publisherNav } from '@/layouts/portal-shell'
import HomePage from '@/pages/home'
import AuthLoginPage from '@/pages/auth/login'
import PublisherBrandsPage from '@/pages/publisher/brands/index'
import PublisherBrandFormPage from '@/pages/publisher/brands/form'
import PublisherComputePage from '@/pages/publisher/compute/index'
import PublisherGeoAnalysisPage from '@/pages/publisher/geo-analysis/index'
import PublisherGeoReportPage from '@/pages/publisher/geo-analysis/report'
import PublisherProjectsPage from '@/pages/publisher/projects/index'
import PublisherProjectCreatePage from '@/pages/publisher/projects/create'
import PublisherWorkspacePage from '@/pages/publisher/projects/workspace'
import PublisherAiPlanPage from '@/pages/publisher/projects/ai-plan'
import PublisherTaskShowPage from '@/pages/publisher/tasks/show'
import PublisherTaskCreatePage from '@/pages/publisher/tasks/create'
import PublisherTaskEditPage from '@/pages/publisher/tasks/edit'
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
          primaryAction={{ label: '+ 创建项目', to: '/publisher/projects/create' }}
        />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <Navigate to="/publisher/projects" replace /> },
      { path: 'brands', element: <PublisherBrandsPage /> },
      { path: 'brands/create', element: <PublisherBrandFormPage /> },
      { path: 'brands/:brandId/edit', element: <PublisherBrandFormPage /> },
      { path: 'compute', element: <PublisherComputePage /> },
      { path: 'geo-analysis', element: <PublisherGeoAnalysisPage /> },
      { path: 'geo-analysis/:analysisId', element: <PublisherGeoReportPage /> },
      { path: 'projects', element: <PublisherProjectsPage /> },
      { path: 'projects/create', element: <PublisherProjectCreatePage /> },
      { path: 'projects/:projectId', element: <PublisherWorkspacePage /> },
      { path: 'projects/:projectId/ai-plan', element: <PublisherAiPlanPage /> },
      { path: 'tasks', element: <Navigate to="/publisher/projects" replace /> },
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
      { path: 'publishers', element: <PlatformPublishersPage /> },
      { path: 'geo-analyses', element: <PlatformGeoAnalysesPage /> },
      { path: 'compute', element: <PlatformComputePage /> },
      { path: 'onboarding', element: <PlatformOnboardingPage /> },
      { path: 'orders', element: <PlatformOrdersPage /> },
      { path: 'disputes', element: <PlatformDisputesPage /> },
      { path: 'config', element: <PlatformConfigPage /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
