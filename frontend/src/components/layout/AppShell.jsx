import { Outlet, ScrollRestoration } from 'react-router-dom'
import AnnouncementBar from './AnnouncementBar'
import Navbar from './Navbar'
import Footer from './Footer'

/**
 * The persistent frame around every route.
 *
 * Structure:
 *   skip link → AnnouncementBar → Navbar → <Outlet/> → Footer
 *
 * `ScrollRestoration` is React Router's own solution for resetting
 * scroll on navigation. Using it means no useEffect of our own —
 * scrolling to the top after clicking a link is a real bug that
 * otherwise needs manual handling.
 *
 * Routes render INTO <Outlet/>, so no page needs to repeat the
 * header or footer markup.
 */
export default function AppShell() {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <ScrollRestoration />

      {/* First tab stop: lets keyboard users skip the header entirely. */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-charcoal-900 focus:px-5 focus:py-2 focus:font-sans focus:text-xs focus:uppercase focus:tracking-widest focus:text-cream-50"
      >
        Skip to content
      </a>

      <AnnouncementBar />
      <Navbar />

      <main id="main" className="flex-1">
        <Outlet />
      </main>

      <Footer />
    </div>
  )
}
