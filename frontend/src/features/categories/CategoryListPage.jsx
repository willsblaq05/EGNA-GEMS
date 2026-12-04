import { useEffect, useState } from 'react'
import { Layers, Plus } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { ApiError } from '../../services/api/client'
import { useAdminAuth } from '../auth/adminAuthContext'
import { deleteCategory, listAdminCategories } from './adminCategoryService'

export default function CategoryListPage() {
  const { csrfToken, expireSession } = useAdminAuth()
  const location = useLocation()
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(location.state?.notice || '')
  const [busyId, setBusyId] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    listAdminCategories()
      .then((result) => { if (active) setCategories(result) })
      .catch((requestError) => {
        if (!active) return
        if (requestError instanceof ApiError && requestError.status === 401) {
          expireSession()
          return
        }
        setError(requestError.message || 'Could not load categories.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [expireSession, reloadKey])

  function retry() {
    setError('')
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  async function removeCategory(category) {
    const confirmed = window.confirm(
      `Delete “${category.name}”? Categories referenced by products cannot be deleted. Reassign those products first.`,
    )
    if (!confirmed || busyId !== null) return
    setBusyId(category.id)
    setNotice('')
    setError('')
    try {
      await deleteCategory(category.id, csrfToken)
      setCategories((current) => current.filter((item) => item.id !== category.id))
      setNotice(`${category.name} was deleted.`)
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        expireSession()
        return
      }
      if (requestError instanceof ApiError && requestError.code === 'resource_conflict') {
        setError('This category still has products. Reassign or delete those products before removing the category.')
      } else {
        setError(requestError.message || 'Category could not be deleted.')
      }
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section aria-labelledby="categories-title" className="mx-auto w-full max-w-6xl">
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-600">EGNA GEMS / Admin</p>
          <h1 id="categories-title" className="mt-2 text-3xl text-charcoal-900 sm:text-4xl">Categories</h1>
          <p className="mt-2 text-sm text-charcoal-600">Keep your product catalogue organized.</p>
        </div>
        <Link to="/admin/categories/new" className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-md bg-charcoal-900 px-4 text-sm font-medium text-cream-50 hover:bg-charcoal-800 sm:self-auto">
          <Plus className="h-4 w-4" aria-hidden="true" /> Add category
        </Link>
      </div>

      {notice && <p className="mb-4 rounded-md bg-success/10 px-4 py-3 text-sm text-success" role="status">{notice}</p>}
      {error && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">
          <span>{error}</span><button type="button" onClick={retry} className="font-semibold underline underline-offset-2">Try again</button>
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-charcoal-900/10 bg-white">
        {loading ? (
          <div className="space-y-3 p-5" aria-label="Loading categories" aria-live="polite">
            {[1, 2, 3].map((item) => <div key={item} className="h-20 animate-pulse rounded bg-charcoal-900/5" />)}
          </div>
        ) : categories.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Layers className="mx-auto h-8 w-8 text-gold-600" aria-hidden="true" />
            <h2 className="mt-3 font-display text-2xl text-charcoal-900">No categories yet</h2>
            <p className="mt-1 text-sm text-charcoal-600">Create a category before adding products.</p>
            <Link to="/admin/categories/new" className="mt-4 inline-flex min-h-10 items-center rounded-md bg-charcoal-900 px-4 text-sm font-medium text-cream-50">Add category</Link>
          </div>
        ) : (
          <ul className="divide-y divide-charcoal-900/10">
            {categories.map((category) => (
              <li key={category.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:px-6 sm:py-5">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-md bg-cream-100 text-gold-600"><Layers className="h-5 w-5" aria-hidden="true" /></div>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-medium text-charcoal-900">{category.name}</h2>
                  <p className="mt-1 truncate text-xs text-charcoal-400">/{category.slug} <span className="px-1">·</span> Position {category.position}</p>
                  {category.description && <p className="mt-2 line-clamp-2 text-sm leading-6 text-charcoal-600">{category.description}</p>}
                </div>
                <div className="flex items-center gap-4 self-end text-sm sm:self-center">
                  <Link to={`/admin/categories/${encodeURIComponent(category.slug)}/edit`} className="font-medium text-gold-600 hover:underline">Edit</Link>
                  <button type="button" disabled={busyId === category.id} onClick={() => removeCategory(category)} className="font-medium text-danger hover:underline disabled:opacity-50">{busyId === category.id ? 'Deleting…' : 'Delete'}</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
