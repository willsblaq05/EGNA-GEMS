import { useEffect, useState } from 'react'
import { ArrowLeft, LoaderCircle } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ApiError } from '../../services/api/client'
import { useAdminAuth } from '../auth/adminAuthContext'
import { createProduct, getProductBySlug, listProductCategories, updateProduct } from './adminProductService'

const EMPTY_FORM = {
  name: '',
  slug: '',
  description: '',
  price: '',
  category_id: '',
  is_available: true,
  is_featured: false,
}

function slugFromName(name) {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export default function ProductFormPage() {
  const { slug } = useParams()
  const isEditing = Boolean(slug)
  const navigate = useNavigate()
  const { csrfToken, expireSession } = useAdminAuth()
  const [categories, setCategories] = useState([])
  const [product, setProduct] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [slugEdited, setSlugEdited] = useState(isEditing)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const productRequest = isEditing ? getProductBySlug(slug) : Promise.resolve(null)
    Promise.all([listProductCategories(), productRequest])
      .then(([categoryList, loadedProduct]) => {
        if (!active) return
        setCategories(categoryList)
        setProduct(loadedProduct)
        if (loadedProduct) {
          setForm({
            name: loadedProduct.name,
            slug: loadedProduct.slug,
            description: loadedProduct.description,
            price: String(loadedProduct.price),
            category_id: String(loadedProduct.category_id),
            is_available: loadedProduct.is_available,
            is_featured: loadedProduct.is_featured,
          })
        }
      })
      .catch((requestError) => {
        if (!active) return
        if (requestError instanceof ApiError && requestError.status === 401) {
          expireSession()
          return
        }
        setError(requestError.message || 'Could not load product form data.')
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
      description: form.description.trim(),
      price: Number(form.price),
      category_id: Number(form.category_id),
      is_available: form.is_available,
      is_featured: form.is_featured,
    }
    try {
      const saved = isEditing
        ? await updateProduct(product.id, payload, csrfToken)
        : await createProduct(payload, csrfToken)
      navigate(`/admin/products/${encodeURIComponent(saved.slug)}`, { replace: true })
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) {
        expireSession()
        return
      }
      setError(requestError.message || 'Product could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <p className="mx-auto max-w-4xl py-16 text-sm text-charcoal-600" aria-live="polite">Loading product details…</p>
  if (isEditing && !product) {
    return (
      <section className="mx-auto max-w-4xl" aria-labelledby="product-form-error-title">
        <h1 id="product-form-error-title" className="font-display text-3xl text-charcoal-900">Product unavailable</h1>
        <p className="mt-3 rounded-md bg-danger/10 p-4 text-sm text-danger" role="alert">{error || 'This product could not be found.'}</p>
        <Link to="/admin/products" className="mt-4 inline-flex min-h-10 items-center gap-2 text-sm font-medium text-charcoal-800"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to products</Link>
      </section>
    )
  }

  return (
    <section aria-labelledby="product-form-title" className="mx-auto w-full max-w-4xl">
      <Link to="/admin/products" className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-charcoal-600 hover:text-charcoal-900"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to products</Link>
      <div className="mb-6 mt-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-600">EGNA GEMS / Products</p>
        <h1 id="product-form-title" className="mt-2 text-3xl text-charcoal-900 sm:text-4xl">{isEditing ? 'Edit product' : 'Add product'}</h1>
      </div>

      {error && <p className="mb-5 rounded-md bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">{error}</p>}
      <form onSubmit={handleSubmit} className="space-y-6 rounded-lg border border-charcoal-900/10 bg-white p-5 shadow-card/40 sm:p-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Product name" id="name" required maxLength={200} value={form.name} onChange={(value) => setForm((current) => ({ ...current, name: value, ...(!slugEdited ? { slug: slugFromName(value) } : {}) }))} />
          <Field label="URL slug" id="slug" required maxLength={100} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={form.slug} onChange={(value) => { setSlugEdited(true); setForm((current) => ({ ...current, slug: value.toLowerCase().replace(/\s+/g, '-') })) }} hint="Lowercase letters, numbers, and hyphens." />
          <Field label="Price (NGN)" id="price" type="number" required min="0.01" step="0.01" value={form.price} onChange={(value) => setForm((current) => ({ ...current, price: value }))} />
          <div>
            <label htmlFor="category_id" className="mb-1.5 block text-sm font-medium text-charcoal-800">Category</label>
            <select id="category_id" required value={form.category_id} onChange={(event) => setForm((current) => ({ ...current, category_id: event.target.value }))} className="min-h-11 w-full rounded-md border border-charcoal-900/20 bg-cream-50 px-3 text-sm">
              <option value="">Select a category</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
            {categories.length === 0 && <p className="mt-1 text-xs text-charcoal-600">Add a category before creating products.</p>}
          </div>
        </div>
        <div>
          <label htmlFor="description" className="mb-1.5 block text-sm font-medium text-charcoal-800">Description</label>
          <textarea id="description" required minLength={1} maxLength={5000} rows={6} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} className="w-full rounded-md border border-charcoal-900/20 bg-cream-50 px-3 py-2.5 text-sm leading-6" />
          <p className="mt-1 text-right text-xs text-charcoal-400">{form.description.length}/5000</p>
        </div>
        <fieldset className="flex flex-wrap gap-x-8 gap-y-3 border-t border-charcoal-900/10 pt-5">
          <legend className="sr-only">Product status</legend>
          <label className="inline-flex min-h-10 items-center gap-2 text-sm text-charcoal-800"><input type="checkbox" checked={form.is_available} onChange={(event) => setForm((current) => ({ ...current, is_available: event.target.checked }))} className="h-4 w-4 accent-charcoal-900" /> Available for customers</label>
          <label className="inline-flex min-h-10 items-center gap-2 text-sm text-charcoal-800"><input type="checkbox" checked={form.is_featured} onChange={(event) => setForm((current) => ({ ...current, is_featured: event.target.checked }))} className="h-4 w-4 accent-charcoal-900" /> Feature on storefront</label>
        </fieldset>
        <div className="flex flex-col-reverse justify-end gap-3 border-t border-charcoal-900/10 pt-5 sm:flex-row">
          <Link to="/admin/products" className="inline-flex min-h-11 items-center justify-center rounded-md border border-charcoal-900/20 px-5 text-sm font-medium text-charcoal-800 hover:bg-cream-100">Cancel</Link>
          <button type="submit" disabled={saving || categories.length === 0} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-charcoal-900 px-5 text-sm font-medium text-cream-50 hover:bg-charcoal-800 disabled:cursor-wait disabled:opacity-60">
            {saving && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}{saving ? 'Saving…' : isEditing ? 'Save changes' : 'Create product'}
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
