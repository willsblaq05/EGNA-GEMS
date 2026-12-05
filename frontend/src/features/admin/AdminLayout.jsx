import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { Gem, LayoutDashboard, Menu, Package, Shapes, X } from 'lucide-react'
import { cn } from '../../utils/cn'
import { useAdminAuth } from '../auth/adminAuthContext'

const NAV_ITEMS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: Shapes },
]

function AdminNavigation({ onNavigate }) {
  return (
    <nav aria-label="Administrator" className="space-y-1">
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors',
              isActive
                ? 'bg-gold-200/60 text-charcoal-900'
                : 'text-charcoal-600 hover:bg-charcoal-900/5 hover:text-charcoal-900',
            )
          }
        >
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}

function SidebarContent({ onNavigate }) {
  return (
    <>
      <NavLink
        to="/"
        className="mb-9 flex items-center gap-2 px-3"
        aria-label="EGNA GEMS storefront"
      >
        <Gem className="h-5 w-5 text-gold-600" aria-hidden="true" />
        <span className="font-display text-lg tracking-[0.14em] text-charcoal-900">
          EGNA GEMS
        </span>
      </NavLink>
      <p className="mb-3 px-3 text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-charcoal-400">
        Store management
      </p>
      <AdminNavigation onNavigate={onNavigate} />
      <div className="mt-auto border-t border-charcoal-900/10 px-3 pt-5">
        <p className="text-xs leading-5 text-charcoal-400">EGNA GEMS Admin</p>
      </div>
    </>
  )
}

function AccountMenu({ admin, onLogout }) {
  const [logoutError, setLogoutError] = useState('')
  const [signingOut, setSigningOut] = useState(false)

  async function handleLogout() {
    if (signingOut) return
    setSigningOut(true)
    setLogoutError('')
    try {
      await onLogout()
    } catch (error) {
      setLogoutError(error.message || 'Sign out failed. Please try again.')
      setSigningOut(false)
    }
  }

  return (
    <details className="group relative">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 rounded-md px-2 text-left hover:bg-charcoal-900/5 focus-visible:outline-offset-2 [&::-webkit-details-marker]:hidden">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-gold-200/70 text-xs font-semibold text-charcoal-800" aria-hidden="true">
          {admin.email.slice(0, 1).toUpperCase()}
        </span>
        <span className="hidden max-w-52 truncate text-sm font-medium text-charcoal-800 sm:block">{admin.email}</span>
        <span className="sr-only">Account menu</span>
      </summary>
      <div className="absolute right-0 top-full z-20 mt-2 w-56 rounded-md border border-charcoal-900/10 bg-cream-50 p-3 shadow-card">
        <p className="break-all px-2 py-1 text-xs text-charcoal-600">{admin.email}</p>
        {logoutError && <p className="px-2 py-1 text-xs text-danger" role="alert">{logoutError}</p>}
        <button
          type="button"
          disabled={signingOut}
          onClick={handleLogout}
          className="mt-2 min-h-10 w-full rounded px-2 text-left text-sm text-charcoal-800 hover:bg-charcoal-900/5 disabled:cursor-wait disabled:opacity-60"
        >
          {signingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </div>
    </details>
  )
}

export default function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { admin, logout } = useAdminAuth()

  return (
    <div className="min-h-screen bg-cream-50 text-charcoal-800 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="hidden border-r border-charcoal-900/10 bg-cream-100 px-4 py-7 lg:flex lg:flex-col">
        <SidebarContent />
      </aside>

      <div className="flex min-h-screen min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-charcoal-900/10 bg-cream-50/95 px-4 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="grid h-10 w-10 place-items-center rounded-md text-charcoal-800 hover:bg-charcoal-900/5 lg:hidden"
              aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'}
              aria-expanded={mobileOpen}
              aria-controls="admin-mobile-navigation"
              onClick={() => setMobileOpen((open) => !open)}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <div>
              <p className="font-display text-lg leading-tight text-charcoal-900 sm:text-xl">Store dashboard</p>
              <p className="hidden text-xs text-charcoal-400 sm:block">Manage your catalogue</p>
            </div>
          </div>
          <AccountMenu admin={admin} onLogout={logout} />
        </header>

        {mobileOpen && (
          <div className="fixed inset-0 z-40 lg:hidden" role="presentation">
            <button
              type="button"
              className="absolute inset-0 h-full w-full cursor-default bg-charcoal-900/30"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
            />
            <aside
              id="admin-mobile-navigation"
              aria-label="Mobile administrator navigation"
              className="absolute inset-y-0 left-0 z-10 flex w-[min(18rem,85vw)] flex-col border-r border-charcoal-900/10 px-4 py-7 shadow-lift"
              style={{ backgroundColor: '#faf7f0', opacity: 1 }}
            >
              <SidebarContent onNavigate={() => setMobileOpen(false)} />
            </aside>
          </div>
        )}

        <main id="admin-main" className="flex-1 px-4 py-8 sm:px-8 sm:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
