import { apiRequest } from '../../services/api/client'

export function listAdminCategories() {
  return apiRequest('/categories')
}

export function getCategoryBySlug(slug) {
  return apiRequest(`/categories/${encodeURIComponent(slug)}`)
}

export function createCategory(payload, csrfToken) {
  return apiRequest('/categories', { method: 'POST', body: payload, csrfToken })
}

export function updateCategory(categoryId, payload, csrfToken) {
  return apiRequest(`/categories/${categoryId}`, { method: 'PATCH', body: payload, csrfToken })
}

export function deleteCategory(categoryId, csrfToken) {
  return apiRequest(`/categories/${categoryId}`, { method: 'DELETE', csrfToken })
}
