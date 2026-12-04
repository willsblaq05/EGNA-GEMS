import { useEffect, useState } from 'react'
import { ArrowLeft, LoaderCircle } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ApiError } from '../../services/api/client'
import { useAdminAuth } from '../auth/adminAuthContext'
import { createCategory, getCategoryBySlug, updateCategory } from './adminCategoryService'

const EMPTY_FORM = { name: '', slug: '', description: '', image_url: '', position: '0' }

function slugFromName(name) {
  return name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export default function CategoryFormPage() {
  const { slug } = useParams()
  const isEditing = Boolean(slug)
  const navigate = useNavigate()
  const { csrfToken, expireSession } = useAdminAuth()
  const [category, setCategory] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [slugEdited, setSlugEdited] = useState(isEditing)
  const [loading, setLoading] = useState(isEditing)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isEditing) return undefined
    let active = true
    getCategoryBySlug(slug)
      .then((result) => {
        if (!active) return
        setCategory(result)
        setForm({
          name: result.name,
          slug: result.slug,
          description: result.description || '',
          image_url: result.image_url || '',
          position: String(result.position),
        })
      })
      .catch((requestError) => {
        if (!active) return
        if (requestError instanceof ApiError && requestError.status === 401) {
          expireSession()
          return
        }
        setError(requestError.message || 'Could not load this category.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [expireSession, isEditing, slug])

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim(),
      description: form.description.trim() || null,
      image_url: form.image_url.trim() || null,
      position: Number(form.position),
    }
    try {
      const saved = isEditing
        ? await updateCategory(category.id, payload, csrfToken)
        : await createCategory(payload, csrfToken)
      navigate('/admin/categories', { replace: true, state: { notice: `${saved.name} was ${isEditing ? 'updated' : 'created'}.` } })
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        expireSession()
        return
      }
      setError(requestError.message || 'Category could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <p className="mx-auto max-w-3xl py-16 text-sm text-charcoal-600" aria-live="polite">Loading category…</p>
  if (isEditing && !category) {
    return (
      <section className="mx-auto max-w-3xl" aria-labelledby="category-error-title">
        <h1 id="category-error-title" className="font-display text-3xl text-charcoal-900">Category unavailable</h1>
        <p className="mt-3 rounded-md bg-danger/10 p-4 text-sm text-danger" role="alert">{error || 'This category could not be found.'}</p>
        <Link to="/admin/categories" className="mt-4 inline-flex min-h-10 items-center gap-2 text-sm font-medium text-charcoal-800"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to categories</Link>
      </section>
    )
  }

  return (
    <section aria-labelledby="category-form-title" className="mx-auto w-full max-w-3xl">
      <Link to="/admin/categories" className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-charcoal-600 hover:text-charcoal-900"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to categories</Link>
      <div className="mb-6 mt-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-600">EGNA GEMS / Categories</p>
        <h1 id="category-form-title" className="mt-2 text-3xl text-charcoal-900 sm:text-4xl">{isEditing ? 'Edit category' : 'Add category'}</h1>
      </div>
      {error && <p className="mb-5 rounded-md bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">{error}</p>}
      <form onSubmit={handleSubmit} className="space-y-5 rounded-lg border border-charcoal-900/10 bg-white p-5 shadow-card/40 sm:p-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Category name" id="category-name" required maxLength={100} value={form.name} onChange={(value) => setForm((current) => ({ ...current, name: value, ...(!slugEdited ? { slug: slugFromName(value) } : {}) }))} />
          <Field label="URL slug" id="category-slug" required maxLength={64} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={form.slug} onChange={(value) => { setSlugEdited(true); setForm((current) => ({ ...current, slug: value.toLowerCase().replace(/\s+/g, '-') })) }} hint="Lowercase letters, numbers, and hyphens." />
        </div>
        <div>
          <label htmlFor="category-description" className="mb-1.5 block text-sm font-medium text-charcoal-800">Description <span className="font-normal text-charcoal-400">(optional)</span></label>
          <textarea id="category-description" maxLength={2000} rows={4} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} className="w-full rounded-md border border-charcoal-900/20 bg-cream-50 px-3 py-2.5 text-sm leading-6" />
          <p className="mt-1 text-right text-xs text-charcoal-400">{form.description.length}/2000</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Image URL or /images/ path" id="category-image" maxLength={500} value={form.image_url} onChange={(value) => setForm((current) => ({ ...current, image_url: value }))} hint="Optional. Use an /images/ path or an HTTP(S) URL." />
          <Field label="Display position" id="category-position" type="number" required min="0" step="1" value={form.position} onChange={(value) => setForm((current) => ({ ...current, position: value }))} hint="Lower values appear first." />
        </div>
        <div className="flex flex-col-reverse justify-end gap-3 border-t border-charcoal-900/10 pt-5 sm:flex-row">
          <Link to="/admin/categories" className="inline-flex min-h-11 items-center justify-center rounded-md border border-charcoal-900/20 px-5 text-sm font-medium text-charcoal-800 hover:bg-cream-100">Cancel</Link>
          <button type="submit" disabled={saving} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-charcoal-900 px-5 text-sm font-medium text-cream-50 hover:bg-charcoal-800 disabled:cursor-wait disabled:opacity-60">
            {saving && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}{saving ? 'Saving…' : isEditing ? 'Save changes' : 'Create category'}
          </button>
        </div>
      </form>
    </section>
  )
}

function Field({ label, id, value, onChange, hint, ...inputProps }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-charcoal-800">{label}</label>
      <input id={id} value={value} onChange={(event) => onChange(event.target.value)} {...inputProps} className="min-h-11 w-full rounded-md border border-charcoal-900/20 bg-cream-50 px-3 text-sm" />
      {hint && <p className="mt-1 text-xs text-charcoal-400">{hint}</p>}
    </div>
  )
}
