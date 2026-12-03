import { createBrowserRouter } from 'react-router-dom'
import AppShell from '../components/layout/AppShell'
import NotFoundPage from './NotFoundPage'
import RouteError from './RouteError'
import ShopPage from '../features/shop/ShopPage'
import HomePage from '../features/home/HomePage'
import ProductPage from '../features/product/ProductPage'
import AboutPage from '../features/about/AboutPage'
import ContactPage from '../features/contact/ContactPage'

/**
 * The route table — the single place that maps URLs to pages.
 *
 * Why `createBrowserRouter` (data router) instead of <BrowserRouter>:
 *   - a root route wraps children in <AppShell/>, so the header and
 *     footer exist once rather than in every page
 *   - `errorElement` catches render/data errors per route
 *   - `ScrollRestoration` only works with a data router
 *   - it is the API React Router v7 recommends, and it is ready for
 *     loaders when Phase 7 swaps mock data for FastAPI responses
 *
 * Every route below maps to a real feature page; unknown URLs fall
 * through to the catch-all NotFoundPage.
 */
export const router = createBrowserRouter([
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
