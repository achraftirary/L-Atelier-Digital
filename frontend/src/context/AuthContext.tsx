import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import axios from 'axios'

export type UserRole = 'ADMIN' | 'CHEF_PROJET' | 'TECHNICIEN'

export interface AuthUser {
  id: string
  email: string
  firstName: string
  lastName: string
  role: UserRole
}

interface AuthContextValue {
  user: AuthUser | null
  token: string | null
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  isAdmin: boolean
  isChefProjet: boolean
  isTechnicien: boolean
  canManageProjects: boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

const API_BASE = '/api'
const TOKEN_KEY = 'atelier_token'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY))

  // Verify token is still valid on mount
  useEffect(() => {
    if (token) {
      axios.get<AuthUser>(`${API_BASE}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(r => setUser(r.data))
        .catch(() => { logout() })
    }
  }, [token])

  const login = async (email: string, password: string) => {
    const { data } = await axios.post<{ token: string; user: AuthUser }>(
      `${API_BASE}/auth/login`,
      { email, password }
    )
    localStorage.setItem(TOKEN_KEY, data.token)
    setToken(data.token)
    setUser(data.user)
  }

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY)
    setToken(null)
    setUser(null)
  }

  const isAdmin = user?.role === 'ADMIN'
  const isChefProjet = user?.role === 'CHEF_PROJET'
  const isTechnicien = user?.role === 'TECHNICIEN'
  const canManageProjects = isAdmin || isChefProjet

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isAdmin, isChefProjet, isTechnicien, canManageProjects }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
