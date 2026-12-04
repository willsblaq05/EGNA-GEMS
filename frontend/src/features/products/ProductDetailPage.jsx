import { useEffect, useState } from 'react'
import { ArrowLeft, Edit3, ImagePlus, Package } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { ApiError } from '../../services/api/client'
import { formatPrice } from '../../utils/format'
import { useAdminAuth } from '../auth/adminAuthContext'
import { getProductBySlug } from './adminProductService'

export default function ProductDetailPage() {
  const { slug } = useParams()
  const { expireSession } = useAdminAuth()
  const [product, setProduct] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    getProductBySlug(slug)
      .then((result) => { if (active) setProduct(result) })
      .catch((requestError) => {
        if (!active) return
        if (requestError instanceof ApiError && requestError.status === 401) {
          expireSession()
          return
        }
        setError(requestError.message || 'Could not load this product.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [expireSession, slug])

  if (loading) return <p className="mx-auto max-w-5xl py-16 text-sm text-charcoal-600" aria-live="polite">Loading product…</p>
  if (error) return <p className="mx-auto max-w-5xl rounded-md bg-danger/10 p-4 text-sm text-danger" role="alert">{error}</p>
  if (!product) return null

  const image = product.images?.[0]?.secure_url
  return (
    <section className="mx-auto w-full max-w-5xl" aria-labelledby="product-detail-title">
      <Link to="/admin/products" className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-charcoal-600 hover:text-charcoal-900"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to products</Link>
      <div className="mt-5 grid gap-7 rounded-lg border border-charcoal-900/10 bg-white p-5 shadow-card/40 sm:grid-cols-[minmax(14rem,0.8fr)_minmax(0,1.2fr)] sm:p-8">
        <div className="aspect-square overflow-hidden rounded-md bg-cream-100">
          {image ? <img src={image} alt={product.name} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center"><Package className="h-10 w-10 text-charcoal-400" aria-hidden="true" /></div>}
        </div>
        <div className="flex flex-col items-start">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-600">{product.category?.name}</p>
          <h1 id="product-detail-title" className="mt-2 text-3xl text-charcoal-900 sm:text-4xl">{product.name}</h1>
          <p className="mt-3 text-xl font-medium text-charcoal-800">{formatPrice(Number(product.price))}</p>
          <p className="mt-5 whitespace-pre-wrap text-sm leading-7 text-charcoal-600">{product.description}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-medium ${product.is_available ? 'bg-success/10 text-success' : 'bg-charcoal-900/5 text-charcoal-600'}`}>{product.is_available ? 'Available' : 'Unavailable'}</span>
            {product.is_featured && <span className="rounded-full bg-gold-200/60 px-3 py-1 text-xs font-medium text-charcoal-800">Featured</span>}
          </div>
          <dl className="mt-6 grid w-full grid-cols-2 gap-3 border-t border-charcoal-900/10 pt-5 text-xs">
            <div><dt className="text-charcoal-400">Slug</dt><dd className="mt-1 break-all text-charcoal-800">{product.slug}</dd></div>
            <div><dt className="text-charcoal-400">Product ID</dt><dd className="mt-1 text-charcoal-800">{product.id}</dd></div>
          </dl>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to={`/admin/products/${encodeURIComponent(product.slug)}/edit`} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-charcoal-900 px-4 text-sm font-medium text-cream-50 hover:bg-charcoal-800"><Edit3 className="h-4 w-4" aria-hidden="true" /> Edit product</Link>
            <Link to={`/admin/products/${encodeURIComponent(product.slug)}/images`} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-charcoal-900/20 px-4 text-sm font-medium text-charcoal-800 hover:bg-cream-100"><ImagePlus className="h-4 w-4" aria-hidden="true" /> Manage images</Link>
          </div>
        </div>
      </div>
    </section>
  )
}
