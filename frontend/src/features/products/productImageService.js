import { apiRequest } from '../../services/api/client'

const imagePath = (productId) => `/products/${productId}/images`

export function listProductImages(productId) {
  return apiRequest(imagePath(productId))
}

export function uploadProductImages(productId, files, csrfToken) {
  const body = new FormData()
  files.forEach((file) => body.append('files', file))
  return apiRequest(imagePath(productId), { method: 'POST', body, csrfToken })
}

export function replaceProductImage(productId, imageId, file, csrfToken) {
  const body = new FormData()
  body.append('file', file)
  return apiRequest(`${imagePath(productId)}/${imageId}`, {
    method: 'PATCH',
    body,
    csrfToken,
  })
}

export function deleteProductImage(productId, imageId, csrfToken) {
  return apiRequest(`${imagePath(productId)}/${imageId}`, {
    method: 'DELETE',
    csrfToken,
  })
}

export function setPrimaryProductImage(productId, imageId, csrfToken) {
  return apiRequest(`${imagePath(productId)}/${imageId}/primary`, {
    method: 'PUT',
    csrfToken,
  })
}

export function reorderProductImages(productId, imageIds, csrfToken) {
  return apiRequest(`${imagePath(productId)}/reorder`, {
    method: 'PUT',
    body: { image_ids: imageIds },
    csrfToken,
  })
}
