import { useCallback, useEffect, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Package, Plus, Search, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ApiError } from '../../services/api/client'
import { formatPrice } from '../../utils/format'
import { useAdminAuth } from '../auth/adminAuthContext'
import { deleteProduct, listAdminProducts, listProductCategories, updateProduct } from './adminProductService'

const PAGE_SIZE = 20

export default function ProductListPage() {
  const { expireSession, csrfToken } = useAdminAuth()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [total, setTotal] = useState(0)
  const [offset, setOffset] = useState(0)
  const [draft, setDraft] = useState({ search: '', category: '', available: 'all', sort: 'newest' })
  const [filters, setFilters] = useState({ search: '', category: '', available: 'all', sort: 'newest' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyProductId, setBusyProductId] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  const showSessionExpired = useCallback((requestError) => {
    if (requestError instanceof ApiError && requestError.status === 401) {
      expireSession()
      return true
    }
    return false
  }, [expireSession])

  useEffect(() => {
    let active = true
    listAdminProducts({ ...filters, limit: PAGE_SIZE, offset })
      .then((result) => {
        if (!active) return
        setProducts(result.items)
        setTotal(result.total)
      })
      .catch((requestError) => {
        if (!active || showSessionExpired(requestError)) return
        setError(requestError.message || 'Could not load products.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [filters, offset, reloadKey, showSessionExpired])

  useEffect(() => {
    let active = true
    listProductCategories()
      .then((result) => { if (active) setCategories(result) })
      .catch((requestError) => {
        if (!active || showSessionExpired(requestError)) return
        setError((current) => current || requestError.message || 'Could not load categories.')
      })
    return () => { active = false }
  }, [reloadKey, showSessionExpired])

  function submitFilters(event) {
    event.preventDefault()
    setError('')
    setLoading(true)
    setOffset(0)
    setFilters({ ...draft, search: draft.search.trim() })
  }

  function retry() {
    setError('')
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  async function changeStatus(product, field) {
    if (busyProductId !== null) return
    setBusyProductId(product.id)
    setError('')
    setNotice('')
    try {
      const updated = await updateProduct(product.id, { [field]: !product[field] }, csrfToken)
      if (field === 'is_available' && filters.available !== 'all') {
        setLoading(true)
        setReloadKey((key) => key + 1)
      } else {
        setProducts((current) => current.map((item) => item.id === product.id ? updated : item))
      }
      setNotice(`${product.name} ${field === 'is_available' ? 'availability' : 'featured status'} updated.`)
    } catch (requestError) {
      if (!showSessionExpired(requestError)) setError(requestError.message || 'Product status could not be updated.')
    } finally {
      setBusyProductId(null)
    }
  }

  async function removeProduct(product) {
    const confirmed = window.confirm(
      `Delete “${product.name}”? This cannot be undone. Its image records will be removed and stored images scheduled for cleanup.`,
    )
    if (!confirmed || busyProductId !== null) return
    setBusyProductId(product.id)
    setError('')
    setNotice('')
    try {
      const result = await deleteProduct(product.id, csrfToken)
      setNotice(result?.cleanup_pending
        ? `${product.name} was deleted. ${result.cleanup_pending} image cleanup task(s) remain pending.`
        : `${product.name} was deleted.`)
      if (products.length === 1 && offset > 0) {
        setLoading(true)
        setOffset((current) => Math.max(0, current - PAGE_SIZE))
      } else {
        setProducts((current) => current.filter((item) => item.id !== product.id))
        setTotal((current) => Math.max(0, current - 1))
      }
    } catch (requestError) {
      if (!showSessionExpired(requestError)) setError(requestError.message || 'Product could not be deleted.')
    } finally {
      setBusyProductId(null)
    }
  }

  const pageNumber = Math.floor(offset / PAGE_SIZE) + 1
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <section aria-labelledby="products-title" className="mx-auto w-full max-w-6xl">
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-600">EGNA GEMS / Admin</p>
          <h1 id="products-title" className="mt-2 text-3xl text-charcoal-900 sm:text-4xl">Products</h1>
          <p className="mt-2 text-sm text-charcoal-600">Search, update, and organize your catalogue.</p>
        </div>
        <Link to="/admin/products/new" className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-md bg-charcoal-900 px-4 text-sm font-medium text-cream-50 hover:bg-charcoal-800 sm:self-auto">
          <Plus className="h-4 w-4" aria-hidden="true" /> Add product
        </Link>
      </div>

      <form onSubmit={submitFilters} className="mb-5 grid gap-3 rounded-lg border border-charcoal-900/10 bg-white p-4 sm:grid-cols-2 lg:grid-cols-[minmax(14rem,1.5fr)_repeat(3,minmax(9rem,1fr))_auto] lg:items-end">
        <div className="sm:col-span-2 lg:col-span-1">
          <label htmlFor="product-search" className="mb-1.5 block text-xs font-medium text-charcoal-600">Search</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-400" aria-hidden="true" />
            <input id="product-search" type="search" maxLength={100} value={draft.search} onChange={(event) => setDraft((current) => ({ ...current, search: event.target.value }))} placeholder="Product name" className="min-h-10 w-full rounded-md border border-charcoal-900/15 bg-cream-50 pl-9 pr-3 text-sm" />
          </div>
        </div>
        <div>
          <label htmlFor="category-filter" className="mb-1.5 block text-xs font-medium text-charcoal-600">Category</label>
          <select id="category-filter" value={draft.category} onChange={(event) => setDraft((current) => ({ ...current, category: event.target.value }))} className="min-h-10 w-full rounded-md border border-charcoal-900/15 bg-cream-50 px-3 text-sm">
            <option value="">All categories</option>
            {categories.map((category) => <option key={category.id} value={category.slug}>{category.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="availability-filter" className="mb-1.5 block text-xs font-medium text-charcoal-600">Availability</label>
          <select id="availability-filter" value={draft.available} onChange={(event) => setDraft((current) => ({ ...current, available: event.target.value }))} className="min-h-10 w-full rounded-md border border-charcoal-900/15 bg-cream-50 px-3 text-sm">
            <option value="all">All products</option><option value="true">Available</option><option value="false">Unavailable</option>
          </select>
        </div>
        <div>
          <label htmlFor="product-sort" className="mb-1.5 block text-xs font-medium text-charcoal-600">Sort by</label>
          <select id="product-sort" value={draft.sort} onChange={(event) => setDraft((current) => ({ ...current, sort: event.target.value }))} className="min-h-10 w-full rounded-md border border-charcoal-900/15 bg-cream-50 px-3 text-sm">
            <option value="newest">Newest</option><option value="name_asc">Name A–Z</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option>
          </select>
        </div>
        <button type="submit" className="min-h-10 rounded-md border border-charcoal-900/20 px-4 text-sm font-medium text-charcoal-800 hover:bg-cream-100">Apply</button>
      </form>

      {notice && <p className="mb-4 rounded-md bg-success/10 px-4 py-3 text-sm text-success" role="status">{notice}</p>}
      {error && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">
          <span>{error}</span><button type="button" onClick={retry} className="font-semibold underline underline-offset-2">Try again</button>
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-charcoal-900/10 bg-white">
        {loading ? (
          <div className="space-y-3 p-5" aria-live="polite" aria-label="Loading products">
            {[1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse rounded bg-charcoal-900/5" />)}
          </div>
        ) : products.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Package className="mx-auto h-8 w-8 text-gold-600" aria-hidden="true" />
            <h2 className="mt-3 font-display text-2xl text-charcoal-900">No products found</h2>
            <p className="mt-1 text-sm text-charcoal-600">Try another search or add your first catalogue item.</p>
            <Link to="/admin/products/new" className="mt-4 inline-flex min-h-10 items-center rounded-md bg-charcoal-900 px-4 text-sm font-medium text-cream-50">Add product</Link>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="bg-cream-100 text-xs uppercase tracking-wide text-charcoal-600">
                  <tr><th scope="col" className="px-5 py-3">Product</th><th scope="col" className="px-4 py-3">Category</th><th scope="col" className="px-4 py-3">Price</th><th scope="col" className="px-4 py-3">Status</th><th scope="col" className="px-4 py-3">Featured</th><th scope="col" className="px-4 py-3 text-right">Actions</th></tr>
                </thead>
                <tbody className="divide-y divide-charcoal-900/10">
                  {products.map((product) => <ProductRow key={product.id} product={product} busy={busyProductId === product.id} onToggle={changeStatus} onDelete={removeProduct} />)}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-charcoal-900/10 md:hidden">
              {products.map((product) => <ProductCard key={product.id} product={product} busy={busyProductId === product.id} onToggle={changeStatus} onDelete={removeProduct} />)}
            </ul>
          </>
        )}
      </div>

      {!loading && total > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-charcoal-600">Showing {offset + 1}–{Math.min(offset + products.length, total)} of {total}</p>
          <div className="flex items-center gap-2">
            <button type="button" disabled={offset === 0} onClick={() => { setLoading(true); setOffset((current) => Math.max(0, current - PAGE_SIZE)) }} className="inline-flex min-h-10 items-center gap-1 rounded-md border border-charcoal-900/15 px-3 text-sm disabled:opacity-40"><ChevronLeft className="h-4 w-4" aria-hidden="true" /> Previous</button>
            <span className="px-1 text-xs text-charcoal-600">Page {pageNumber} of {pageCount}</span>
            <button type="button" disabled={offset + PAGE_SIZE >= total} onClick={() => { setLoading(true); setOffset((current) => current + PAGE_SIZE) }} className="inline-flex min-h-10 items-center gap-1 rounded-md border border-charcoal-900/15 px-3 text-sm disabled:opacity-40">Next <ChevronRight className="h-4 w-4" aria-hidden="true" /></button>
          </div>
        </div>
      )}
    </section>
  )
}

function ProductRow({ product, busy, onToggle, onDelete }) {
  const image = product.images?.[0]?.thumbnail_url
  return (
    <tr className="align-middle">
      <td className="px-5 py-3">
        <div className="flex min-w-56 items-center gap-3">
          {image ? <img src={image} alt="" loading="lazy" className="h-11 w-11 rounded bg-cream-100 object-cover" /> : <span className="grid h-11 w-11 place-items-center rounded bg-cream-100"><Package className="h-4 w-4 text-charcoal-400" aria-hidden="true" /></span>}
          <div className="min-w-0"><Link to={`/admin/products/${encodeURIComponent(product.slug)}`} className="block truncate font-medium text-charcoal-900 hover:underline">{product.name}</Link><span className="block truncate text-xs text-charcoal-400">/{product.slug}</span></div>
        </div>
      </td>
      <td className="px-4 py-3 text-charcoal-600">{product.category?.name}</td>
      <td className="whitespace-nowrap px-4 py-3 text-charcoal-800">{formatPrice(Number(product.price))}</td>
      <td className="px-4 py-3"><ToggleButton label="Available" checked={product.is_available} disabled={busy} onClick={() => onToggle(product, 'is_available')} /></td>
      <td className="px-4 py-3"><ToggleButton label="Featured" checked={product.is_featured} disabled={busy} onClick={() => onToggle(product, 'is_featured')} /></td>
      <td className="whitespace-nowrap px-4 py-3 text-right"><Link to={`/admin/products/${encodeURIComponent(product.slug)}/edit`} className="font-medium text-gold-600 hover:underline">Edit</Link><button type="button" disabled={busy} onClick={() => onDelete(product)} className="ml-4 font-medium text-danger hover:underline disabled:opacity-50">Delete</button></td>
    </tr>
  )
}

function ProductCard({ product, busy, onToggle, onDelete }) {
  const image = product.images?.[0]?.thumbnail_url
  return (
    <li className="p-4">
      <div className="flex gap-3">
        {image ? <img src={image} alt="" loading="lazy" className="h-14 w-14 rounded bg-cream-100 object-cover" /> : <span className="grid h-14 w-14 place-items-center rounded bg-cream-100"><Package className="h-5 w-5 text-charcoal-400" aria-hidden="true" /></span>}
        <div className="min-w-0 flex-1"><Link to={`/admin/products/${encodeURIComponent(product.slug)}`} className="block truncate text-sm font-medium text-charcoal-900">{product.name}</Link><p className="mt-1 truncate text-xs text-charcoal-400">{product.category?.name} · {formatPrice(Number(product.price))}</p><div className="mt-2 flex flex-wrap gap-2"><ToggleButton label="Available" checked={product.is_available} disabled={busy} onClick={() => onToggle(product, 'is_available')} /><ToggleButton label="Featured" checked={product.is_featured} disabled={busy} onClick={() => onToggle(product, 'is_featured')} /></div></div>
      </div>
      <div className="mt-3 flex justify-end gap-4 text-sm"><Link to={`/admin/products/${encodeURIComponent(product.slug)}/edit`} className="font-medium text-gold-600">Edit</Link><button type="button" disabled={busy} onClick={() => onDelete(product)} className="font-medium text-danger disabled:opacity-50">Delete</button></div>
    </li>
  )
}

function ToggleButton({ label, checked, disabled, onClick }) {
  const Icon = checked ? Check : X
  return (
    <button type="button" disabled={disabled} aria-pressed={checked} onClick={onClick} className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-colors disabled:cursor-wait disabled:opacity-50 ${checked ? 'bg-success/10 text-success' : 'bg-charcoal-900/5 text-charcoal-600 hover:bg-charcoal-900/10'}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />{label}: {checked ? 'Yes' : 'No'}
    </button>
  )
}
