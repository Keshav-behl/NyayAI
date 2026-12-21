import { createContext, useContext, useState, useEffect } from 'react'
import api from '../services/api'
import { setAccessToken, refreshSession, onSessionEnd, clearLegacyTokens } from '../services/session'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Restore the session from the refresh cookie on load.
  useEffect(() => {
    clearLegacyTokens()
    let cancelled = false
    refreshSession()
      .then((data) => { if (!cancelled) setUser(data.user || null) })
      .catch(() => { if (!cancelled) setUser(null) })
      .finally(() => { if (!cancelled) setLoading(false) })
    const off = onSessionEnd(() => setUser(null))
    return () => { cancelled = true; off() }
  }, [])

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password })
    const { user, accessToken } = res.data.data
    setAccessToken(accessToken)
    setUser(user)
    return user
  }

  const register = async (email, password, role = 'CLIENT') => {
    const res = await api.post('/auth/register', { email, password, role })
    const { user, accessToken } = res.data.data
    setAccessToken(accessToken)
    setUser(user)
    return user
  }

  const logout = async () => {
    try { await api.post('/auth/logout') } catch { /* signed out locally anyway */ }
    setAccessToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
