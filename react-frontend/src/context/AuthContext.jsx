import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import api from '../services/api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [token, setToken]     = useState(() => localStorage.getItem('token'))

  useEffect(() => {
    if (!token) {
      setLoading(false)
      return
    }

    api.get('/auth/me')
      .then(res => setUser(res.data.user))
      .catch(() => {
        localStorage.removeItem('token')
        setToken(null)
      })
      .finally(() => setLoading(false))
  }, [token])

  // `verifyToken` comes from the email verification link -- passing it here
  // is what activates a new account on its first sign-in.
  const login = useCallback(async (email, password, verifyToken = '') => {
    const res = await api.post('/auth/login', { email, password, token: verifyToken || undefined })
    const { token: jwt, user: userData } = res.data
    localStorage.setItem('token', jwt)
    setToken(jwt)
    setUser(userData)
    return userData
  }, [])

  // Registering no longer signs the user in -- it only sends the
  // verification email. The account is usable after they open the link.
  const register = useCallback(async (formData) => {
    const res = await api.post('/auth/register', formData)
    return res.data
  }, [])

  const logout = useCallback(async () => {
    try { await api.post('/auth/logout') } catch (_) { /* ignore */ }
    localStorage.removeItem('token')
    setToken(null)
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, setUser, loading, token, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
