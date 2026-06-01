import { RouterProvider } from 'react-router-dom'
import { AppProviders } from '@/app-providers'
import { router } from '@/router'

/** Inertia 根页面：承载现有 React Router 三端 MVP，后续可拆为独立 Inertia 页面 */
export default function GeoApp() {
  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  )
}
