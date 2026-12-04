import { Navigate, useLocation } from 'react-router-dom'
import { useAdminAuth } from './adminAuthContext'

export default function RequireAdmin({ children }) {
  const { status } = useAdminAuth()
  const location = useLocation()

  if (status === 'checking') {
    return (
      <main className="grid min-h-screen place-items-center bg-cream-50 px-6" aria-live="polite">
        <p className="text-sm text-charcoal-600">Checking administrator session…</p>
      </main>
    )
  }

  if (status !== 'authenticated') {
    return <Navigate to="/admin/login" replace state={{ from: location }} />
  }

  return children
}
