import { useState } from 'react'
import { Gem, LoaderCircle } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../../services/api/client'
import { useAdminAuth } from './adminAuthContext'

function destinationFrom(location) {
  const target = location.state?.from
  if (target?.pathname?.startsWith('/admin/') && target.pathname !== '/admin/login') {
    return `${target.pathname}${target.search || ''}${target.hash || ''}`
  }
  if (target?.pathname === '/admin') return '/admin'
  return '/admin'
}

export default function AdminLoginPage() {
  const { login, status } = useAdminAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (status === 'checking') {
    return <main className="grid min-h-screen place-items-center bg-cream-50" aria-live="polite">Checking administrator session…</main>
  }
  if (status === 'authenticated') return <Navigate to={destinationFrom(location)} replace />

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.')
      return
    }
    if (!password || password.length > 128) {
      setError('Enter your password (maximum 128 characters).')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await login(email.trim(), password)
      navigate(destinationFrom(location), { replace: true })
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 429) {
        const wait = requestError.retryAfter
        setError(wait ? `Too many attempts. Please wait ${wait} seconds and try again.` : requestError.message)
      } else if (requestError instanceof ApiError && requestError.status === 401) {
        setError('The email or password is incorrect.')
      } else {
        setError(requestError.message || 'Sign in failed. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-cream-100 px-4 py-10">
      <div className="w-full max-w-md">
        <Link to="/" className="mx-auto mb-8 flex w-fit items-center gap-2" aria-label="EGNA GEMS storefront">
          <Gem className="h-6 w-6 text-gold-600" aria-hidden="true" />
          <span className="font-display text-xl tracking-[0.16em] text-charcoal-900">EGNA GEMS</span>
        </Link>
        <section className="rounded-lg border border-charcoal-900/10 bg-cream-50 p-6 shadow-card sm:p-9" aria-labelledby="login-title">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-600">Store administration</p>
          <h1 id="login-title" className="mt-2 text-3xl text-charcoal-900">Sign in</h1>
          <p className="mt-2 text-sm leading-6 text-charcoal-600">Use your administrator account to manage the EGNA GEMS catalogue.</p>

          <form className="mt-7 space-y-5" onSubmit={handleSubmit} noValidate>
            <div>
              <label htmlFor="admin-email" className="mb-1.5 block text-sm font-medium text-charcoal-800">Email address</label>
              <input
                id="admin-email"
                name="email"
                type="email"
                autoComplete="username"
                required
                maxLength={320}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="min-h-11 w-full rounded-md border border-charcoal-900/20 bg-white px-3 text-sm text-charcoal-900 placeholder:text-charcoal-400 focus:border-gold-600 focus:outline-none focus:ring-2 focus:ring-gold-500/20"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'login-error' : undefined}
              />
            </div>
            <div>
              <label htmlFor="admin-password" className="mb-1.5 block text-sm font-medium text-charcoal-800">Password</label>
              <input
                id="admin-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                maxLength={128}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="min-h-11 w-full rounded-md border border-charcoal-900/20 bg-white px-3 text-sm text-charcoal-900 focus:border-gold-600 focus:outline-none focus:ring-2 focus:ring-gold-500/20"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'login-error' : undefined}
              />
            </div>
            {error && <p id="login-error" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">{error}</p>}
            <button
              type="submit"
              disabled={submitting || !email.trim() || !password}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-charcoal-900 px-4 text-sm font-medium text-cream-50 transition-colors hover:bg-charcoal-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </section>
      </div>
    </main>
  )
}
