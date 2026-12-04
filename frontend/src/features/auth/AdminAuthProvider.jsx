import { useCallback, useEffect, useMemo, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { apiRequest } from '../../services/api/client'
import { AdminAuthContext } from './adminAuthContext'

export default function AdminAuthProvider() {
  const [admin, setAdmin] = useState(null)
  const [csrfToken, setCsrfToken] = useState(null)
  const [status, setStatus] = useState('checking')

  useEffect(() => {
    let active = true
    apiRequest('/auth/me')
      .then((result) => {
        if (!active) return
        setAdmin(result.admin)
        setCsrfToken(result.csrf_token)
        setStatus('authenticated')
      })
      .catch(() => {
        if (!active) return
        setAdmin(null)
        setCsrfToken(null)
        setStatus('anonymous')
      })

    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (email, password) => {
    const result = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password },
    })
    setAdmin(result.admin)
    setCsrfToken(result.csrf_token)
    setStatus('authenticated')
  }, [])

  const logout = useCallback(async () => {
    await apiRequest('/auth/logout', { method: 'POST', csrfToken })
    setAdmin(null)
    setCsrfToken(null)
    setStatus('anonymous')
  }, [csrfToken])

  const expireSession = useCallback(() => {
    setAdmin(null)
    setCsrfToken(null)
    setStatus('anonymous')
  }, [])

  const value = useMemo(
    () => ({ admin, status, csrfToken, login, logout, expireSession }),
    [admin, status, csrfToken, login, logout, expireSession],
  )

  return (
    <AdminAuthContext.Provider value={value}>
      <Outlet />
    </AdminAuthContext.Provider>
  )
}
