/** Proxy API calls through the storefront origin so admin cookies remain same-site. */
export async function onRequest({ request, env }) {
  if (!env.API_ORIGIN) {
    return new Response('API_ORIGIN is not configured.', { status: 500 })
  }

  const incomingUrl = new URL(request.url)
  const upstreamUrl = new URL(`${incomingUrl.pathname}${incomingUrl.search}`, env.API_ORIGIN)
  const headers = new Headers(request.headers)

  // These headers describe the browser-to-Cloudflare connection, not the
  // Cloudflare-to-Render connection. Keep Origin and Cookie for API security.
  for (const name of [
    'connection',
    'host',
    'keep-alive',
    'proxy-authenticate',
    'proxy-authorization',
    'te',
    'trailer',
    'transfer-encoding',
    'upgrade',
  ]) {
    headers.delete(name)
  }

  const init = {
    method: request.method,
    headers,
    redirect: 'manual',
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = request.body
  }

  const upstreamResponse = await fetch(upstreamUrl, init)
  return new Response(upstreamResponse.body, upstreamResponse)
}
