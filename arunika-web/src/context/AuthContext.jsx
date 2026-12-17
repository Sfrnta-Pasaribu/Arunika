import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, getToken, setToken } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(getToken()))

  useEffect(() => {
    if (!getToken()) return
    api('/me')
      .then(setUser)
      .catch(() => setToken(null))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    const onUnauthorized = () => {
      setToken(null)
      setUser(null)
    }
    window.addEventListener('arunika:unauthorized', onUnauthorized)
    return () => window.removeEventListener('arunika:unauthorized', onUnauthorized)
  }, [])

  const authenticate = useCallback(async (path, body) => {
    const data = await api(path, { method: 'POST', body })
    setToken(data.token)
    setUser(data.user)
    return data.user
  }, [])

  const login = useCallback((email, password) => authenticate('/login', { email, password }), [authenticate])
  const register = useCallback((name, email, password) => authenticate('/register', { name, email, password }), [authenticate])

  const logout = useCallback(async () => {
    try {
      await api('/logout', { method: 'POST' })
    } catch {
      /* token mungkin sudah tidak berlaku */
    }
    setToken(null)
    setUser(null)
  }, [])

  const value = useMemo(() => ({ user, setUser, loading, login, register, logout }), [user, setUser, loading, login, register, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth harus dipakai di dalam AuthProvider')
  return ctx
}
