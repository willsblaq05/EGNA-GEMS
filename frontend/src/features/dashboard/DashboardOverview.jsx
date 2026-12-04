import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, Boxes, Package, Shapes, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ApiError } from '../../services/api/client'
import { useAdminAuth } from '../auth/adminAuthContext'
import { getDashboardOverview } from './dashboardService'

const METRICS = [
  { key: 'totalProducts', label: 'Total products', icon: Package },
  { key: 'availableProducts', label: 'Available', icon: Boxes },
  { key: 'featuredProducts', label: 'Featured', icon: Sparkles },
  { key: 'categories', label: 'Categories', icon: Shapes },
]

function MetricCard({ label, value, Icon }) {
  return (
    <article className="rounded-lg border border-charcoal-900/10 bg-white p-5 shadow-card/40 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-charcoal-600">{label}</p>
        <Icon className="h-4 w-4 text-gold-600" aria-hidden="true" />
      </div>
      <p className="mt-4 font-display text-4xl text-charcoal-900" aria-label={`${value} ${label.toLowerCase()}`}>
        {value.toLocaleString()}
      </p>
    </article>
  )
}

function OverviewLoading() {
  return (
    <div className="space-y-8" aria-label="Loading dashboard overview" aria-live="polite">
      <div className="h-20 max-w-md animate-pulse rounded bg-charcoal-900/5" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {METRICS.map(({ key }) => <div key={key} className="h-32 animate-pulse rounded-lg bg-charcoal-900/5" />)}
      </div>
      <div className="h-64 animate-pulse rounded-lg bg-charcoal-900/5" />
    </div>
  )
}

function OverviewError({ onRetry, message }) {
  return (
    <div className="rounded-lg border border-danger/20 bg-white p-6" role="alert">
      <h2 className="font-display text-2xl text-charcoal-900">Overview unavailable</h2>
      <p className="mt-2 text-sm text-charcoal-600">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 min-h-10 rounded-md border border-charcoal-900/20 px-4 text-sm font-medium text-charcoal-800 hover:bg-cream-100"
      >
        Try again
      </button>
    </div>
  )
}

function latestDate(value) {
  if (!value) return 'Date unavailable'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'
  return new Intl.DateTimeFormat('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export default function DashboardOverview() {
  const { expireSession } = useAdminAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)

  const retry = useCallback(() => {
    setError('')
    setLoading(true)
    setReloadKey((key) => key + 1)
  }, [])

  useEffect(() => {
    let active = true
    getDashboardOverview()
      .then((overview) => {
        if (active) setData(overview)
      })
      .catch((requestError) => {
        if (!active) return
        if (requestError instanceof ApiError && requestError.status === 401) {
          expireSession()
          return
        }
        setError(requestError.message || 'Please check your connection and try again.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [expireSession, reloadKey])

  return (
    <section aria-labelledby="overview-title" className="mx-auto w-full max-w-6xl">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-600">EGNA GEMS / Admin</p>
          <h1 id="overview-title" className="mt-2 text-3xl text-charcoal-900 sm:text-4xl">Overview</h1>
          <p className="mt-2 text-sm text-charcoal-600">A live snapshot of your product catalogue.</p>
        </div>
        <Link to="/admin/products" className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-md bg-charcoal-900 px-4 text-sm font-medium text-cream-50 hover:bg-charcoal-800 sm:self-auto">
          Manage products <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {loading ? <OverviewLoading /> : error ? <OverviewError message={error} onRetry={retry} /> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Catalogue metrics">
            {METRICS.map(({ key, label, icon }) => (
              <MetricCard key={key} label={label} value={data[key]} Icon={icon} />
            ))}
          </div>

          <section aria-labelledby="latest-products-title" className="mt-8 overflow-hidden rounded-lg border border-charcoal-900/10 bg-white shadow-card/40">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-charcoal-900/10 px-5 py-4 sm:px-6">
              <div>
                <h2 id="latest-products-title" className="font-display text-2xl text-charcoal-900">Latest additions</h2>
                <p className="mt-1 text-xs text-charcoal-400">Recently created products, newest first</p>
              </div>
              <Link to="/admin/products" className="inline-flex min-h-10 items-center gap-1 text-sm font-medium text-gold-600 hover:text-charcoal-900">
                View catalogue <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            {data.latestProducts.length === 0 ? (
              <div className="px-5 py-12 text-center sm:px-6">
                <Package className="mx-auto h-7 w-7 text-gold-600" aria-hidden="true" />
                <h3 className="mt-3 font-medium text-charcoal-900">No products yet</h3>
                <p className="mt-1 text-sm text-charcoal-600">Products you add will appear here.</p>
                <Link to="/admin/products" className="mt-4 inline-flex min-h-10 items-center rounded-md border border-charcoal-900/20 px-4 text-sm font-medium hover:bg-cream-100">Go to products</Link>
              </div>
            ) : (
              <ul className="divide-y divide-charcoal-900/10">
                {data.latestProducts.map((product) => {
                  const image = product.images?.[0]?.thumbnail_url
                  return (
                    <li key={product.id} className="flex items-center gap-3 px-5 py-3 sm:gap-4 sm:px-6">
                      {image ? (
                        <img src={image} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-md bg-cream-100 object-cover" />
                      ) : (
                        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-md bg-cream-100">
                          <Package className="h-5 w-5 text-charcoal-400" aria-hidden="true" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-charcoal-900">{product.name}</p>
                        <p className="mt-1 truncate text-xs text-charcoal-400">{product.category?.name || 'Category unavailable'}</p>
                      </div>
                      <span className={`hidden rounded-full px-2.5 py-1 text-xs font-medium sm:inline-flex ${product.is_available ? 'bg-success/10 text-success' : 'bg-charcoal-900/5 text-charcoal-600'}`}>
                        {product.is_available ? 'Available' : 'Unavailable'}
                      </span>
                      <time className="w-20 shrink-0 text-right text-xs text-charcoal-400 sm:w-28">{latestDate(product.created_at)}</time>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Link to="/admin/products" className="flex min-h-14 items-center justify-between rounded-lg border border-charcoal-900/10 bg-white px-5 text-sm font-medium text-charcoal-800 hover:border-gold-500/50 hover:bg-cream-100">
              Manage products <ArrowRight className="h-4 w-4 text-gold-600" aria-hidden="true" />
            </Link>
            <Link to="/admin/categories" className="flex min-h-14 items-center justify-between rounded-lg border border-charcoal-900/10 bg-white px-5 text-sm font-medium text-charcoal-800 hover:border-gold-500/50 hover:bg-cream-100">
              Manage categories <ArrowRight className="h-4 w-4 text-gold-600" aria-hidden="true" />
            </Link>
          </div>
        </>
      )}
    </section>
  )
}
