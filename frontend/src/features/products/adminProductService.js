import { apiRequest } from '../../services/api/client'

export function listAdminProducts({ search, category, available, sort, limit, offset }) {
  const query = new URLSearchParams()
  if (search) query.set('search', search)
  if (category) query.set('category', category)
  if (available !== 'all') query.set('available', available)
  query.set('sort', sort)
  query.set('limit', String(limit))
  query.set('offset', String(offset))
  return apiRequest(`/products?${query.toString()}`)
}

export function listProductCategories() {
  return apiRequest('/categories')
}

export function getProductBySlug(slug) {
  return apiRequest(`/products/${encodeURIComponent(slug)}`)
}

export function createProduct(payload, csrfToken) {
  return apiRequest('/products', { method: 'POST', body: payload, csrfToken })
}

export function updateProduct(productId, payload, csrfToken) {
  return apiRequest(`/products/${productId}`, { method: 'PATCH', body: payload, csrfToken })
}

export function deleteProduct(productId, csrfToken) {
  return apiRequest(`/products/${productId}`, { method: 'DELETE', csrfToken })
}
