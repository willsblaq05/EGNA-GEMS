import { ApiError, apiRequest } from './api/client'
import { CATEGORY_ARTWORK, DEFAULT_CATEGORY_ARTWORK } from '../config/categoryArtwork'

const PUBLIC_REQUEST = { credentials: 'omit' }
const API_SORT = {
  newest: 'newest',
  'price-asc': 'price_asc',
  'price-desc': 'price_desc',
  name_asc: 'name_asc',
}

function mapProduct(product) {
  const images = [...(product.images || [])].sort(
    (left, right) => left.display_order - right.display_order,
  )
  const categorySlug = product.category?.slug || ''

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    price: Number(product.price),
    category: categorySlug,
    categoryName: product.category?.name || categorySlug,
    images: images.map((image) => image.secure_url),
    thumbnailUrl: images[0]?.thumbnail_url || images[0]?.secure_url || '',
    featured: product.is_featured,
    available: product.is_available,
    createdAt: product.created_at?.slice(0, 10) || '',
    updatedAt: product.updated_at,
  }
}

function mapCategory(category) {
  return {
    id: category.id,
    slug: category.slug,
    label: category.name,
    blurb: category.description || '',
    image: category.image_url || CATEGORY_ARTWORK[category.slug] || DEFAULT_CATEGORY_ARTWORK,
    position: category.position,
  }
}

function listPath({ query = '', category = 'all', sort = 'newest', limit = 20, offset = 0, available, featured }) {
  const params = new URLSearchParams()
  if (query.trim()) params.set('search', query.trim())
  if (category && category !== 'all') params.set('category', category)
  if (available !== undefined) params.set('available', String(available))
  if (featured !== undefined) params.set('featured', String(featured))
  params.set('sort', API_SORT[sort] || 'newest')
  params.set('limit', String(Math.min(100, Math.max(1, limit))))
  params.set('offset', String(Math.max(0, offset)))
  return `/products?${params.toString()}`
}

/** Server-side search/filter/sort with explicit pagination metadata. */
export async function searchProducts(options = {}, requestOptions = {}) {
  const result = await apiRequest(listPath(options), { ...PUBLIC_REQUEST, ...requestOptions })
  return {
    ...result,
    items: result.items.map(mapProduct),
  }
}

/** Single product by slug, or null when the API reports a not-found response. */
export async function getProductBySlug(slug) {
  try {
    const product = await apiRequest(`/products/${encodeURIComponent(slug)}`, PUBLIC_REQUEST)
    return mapProduct(product)
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}

export async function getFeaturedProducts(limit = 4) {
  const result = await apiRequest(
    listPath({ featured: true, sort: 'newest', limit, offset: 0 }),
    PUBLIC_REQUEST,
  )
  return result.items.map(mapProduct)
}

export async function getRelatedProducts(product, limit = 4) {
  const result = await apiRequest(
    listPath({ category: product.category, sort: 'newest', limit: Math.min(limit + 1, 100), offset: 0 }),
    PUBLIC_REQUEST,
  )
  return result.items.map(mapProduct).filter((candidate) => candidate.id !== product.id).slice(0, limit)
}

export async function getCategories() {
  const categories = await apiRequest('/categories', PUBLIC_REQUEST)
  return categories.map(mapCategory)
}

export async function getCategoryBySlug(slug) {
  try {
    const category = await apiRequest(`/categories/${encodeURIComponent(slug)}`, PUBLIC_REQUEST)
    return mapCategory(category)
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}

/** Safe label fallback for older call sites while data loads. */
export function getCategoryLabel(slug, label) {
  return label || slug
}
