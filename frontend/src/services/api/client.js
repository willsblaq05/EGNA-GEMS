const configuredApiUrl = import.meta.env.VITE_API_BASE_URL?.trim()
const API_BASE_URL = (configuredApiUrl || 'http://localhost:8000/api/v1').replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(message, status, code = null, retryAfter = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.retryAfter = retryAfter
  }
}

function validationMessage(details) {
  if (typeof details === 'string' && details.trim()) return details
  if (!Array.isArray(details)) return null

  const messages = details
    .map((item) => {
      if (typeof item === 'string') return item
      if (!item || typeof item !== 'object' || typeof item.msg !== 'string') return null
      const location = Array.isArray(item.loc)
        ? item.loc.filter((part) => part !== 'body' && part !== 'query').join('.')
        : ''
      return location ? `${location}: ${item.msg}` : item.msg
    })
    .filter(Boolean)

  return messages.length ? messages.join(' ') : null
}

function errorMessage(payload, status) {
  const applicationMessage = payload?.error?.message
  if (typeof applicationMessage === 'string' && applicationMessage) return applicationMessage

  const detailMessage = validationMessage(payload?.detail)
  if (detailMessage) return detailMessage

  return `The request could not be completed (HTTP ${status}). Please try again.`
}

async function readResponseBody(response) {
  if (response.status === 204 || response.status === 205) return null
  const text = await response.text()
  if (!text) return null

  const contentType = response.headers.get('Content-Type') || ''
  if (contentType.includes('json')) {
    try {
      return JSON.parse(text)
    } catch {
      return text
    }
  }
  return text
}

/** Send an API request; JSON is automatic, while FormData keeps its browser boundary. */
export async function apiRequest(
  path,
  {
    method = 'GET',
    body,
    csrfToken,
    headers,
    credentials = 'include',
    signal,
    cache = 'no-store',
  } = {},
) {
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) {
    throw new TypeError('API paths must be relative paths beginning with one slash.')
  }

  const requestHeaders = new Headers(headers)
  requestHeaders.set('Accept', 'application/json')
  if (csrfToken) requestHeaders.set('X-CSRF-Token', csrfToken)

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData
  const isBodyInit =
    typeof body === 'string' ||
    (typeof Blob !== 'undefined' && body instanceof Blob) ||
    (typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams)
  let requestBody = body
  if (isFormData) {
    // The browser adds the multipart boundary; setting this header manually breaks parsing.
    requestHeaders.delete('Content-Type')
  } else if (body !== undefined && !isBodyInit) {
    requestHeaders.set('Content-Type', 'application/json')
    requestBody = JSON.stringify(body)
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: requestHeaders,
      credentials,
      cache,
      signal,
      body: requestBody,
    })
  } catch (error) {
    if (error?.name === 'AbortError') throw error
    throw new ApiError('Unable to reach the server. Check your connection and try again.', 0)
  }

  const payload = await readResponseBody(response)
  if (response.ok) return payload

  throw new ApiError(
    errorMessage(payload, response.status),
    response.status,
    payload?.error?.code || null,
    response.headers.get('Retry-After'),
  )
}
