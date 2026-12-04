import { createBrowserRouter } from 'react-router-dom'
import AppShell from '../components/layout/AppShell'
import NotFoundPage from './NotFoundPage'
import RouteError from './RouteError'
import ShopPage from '../features/shop/ShopPage'
import HomePage from '../features/home/HomePage'
import ProductPage from '../features/product/ProductPage'
import AboutPage from '../features/about/AboutPage'
import ContactPage from '../features/contact/ContactPage'
import AdminLayout from '../features/admin/AdminLayout'
import AdminAuthProvider from '../features/auth/AdminAuthProvider'
import AdminLoginPage from '../features/auth/AdminLoginPage'
import RequireAdmin from '../features/auth/RequireAdmin'
import DashboardOverview from '../features/dashboard/DashboardOverview'
import ProductListPage from '../features/products/ProductListPage'
import ProductFormPage from '../features/products/ProductFormPage'
import ProductDetailPage from '../features/products/ProductDetailPage'
import ProductImagesPage from '../features/products/ProductImagesPage'
import CategoryListPage from '../features/categories/CategoryListPage'
import CategoryFormPage from '../features/categories/CategoryFormPage'

/**
 * The route table — the single place that maps URLs to pages.
 *
 * Why `createBrowserRouter` (data router) instead of <BrowserRouter>:
 *   - a root route wraps children in <AppShell/>, so the header and
 *     footer exist once rather than in every page
 *   - `errorElement` catches render/data errors per route
 *   - `ScrollRestoration` only works with a data router
 *   - it is the API React Router v7 recommends, and it supports
 *     loaders alongside the storefront's live API services
 *
 * Every route below maps to a real feature page; unknown URLs fall
 * through to the catch-all NotFoundPage.
 */
export const router = createBrowserRouter([
  {
    path: '/admin',
    element: <AdminAuthProvider />,
    errorElement: <RouteError />,
    children: [
      { path: 'login', element: <AdminLoginPage /> },
      {
        element: (
          <RequireAdmin>
            <AdminLayout />
          </RequireAdmin>
        ),
        children: [
          { index: true, element: <DashboardOverview /> },
          { path: 'products', element: <ProductListPage /> },
          { path: 'products/new', element: <ProductFormPage /> },
          { path: 'products/:slug/edit', element: <ProductFormPage /> },
          { path: 'products/:slug/images', element: <ProductImagesPage /> },
          { path: 'products/:slug', element: <ProductDetailPage /> },
          { path: 'categories', element: <CategoryListPage /> },
          { path: 'categories/new', element: <CategoryFormPage /> },
          { path: 'categories/:slug/edit', element: <CategoryFormPage /> },
        ],
      },
    ],
  },
  {
    path: '/',
    element: <AppShell />,
    errorElement: <RouteError />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: 'shop',
        element: <ShopPage />,
      },
      {
        path: 'products/:slug',
        element: <ProductPage />,
      },
      {
        path: 'about',
        element: <AboutPage />,
      },
      {
        path: 'contact',
        element: <ContactPage />,
      },
      // Catch-all: any unknown URL renders the 404 page.
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
