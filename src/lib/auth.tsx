import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { adminLogin as apiAdminLogin, adminLogout as apiAdminLogout, adminMe, getToken, setToken, type AdminSession } from './api'

interface AuthCtx {
  user: AdminSession | null
  initializing: boolean
  login: (identifier: string, password: string) => Promise<AdminSession>
  logout: () => Promise<void>
}

const Ctx = createContext<AuthCtx | null>(null)

function readStoredProfile(): AdminSession | null {
  try {
    const raw = localStorage.getItem('playbeat_admin_profile')
    return raw ? (JSON.parse(raw) as AdminSession) : null
  } catch {
    return null
  }
}

function storeProfile(admin: AdminSession | null) {
  try {
    if (admin) localStorage.setItem('playbeat_admin_profile', JSON.stringify(admin))
    else localStorage.removeItem('playbeat_admin_profile')
  } catch {
    /* storage unavailable */
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminSession | null>(readStoredProfile)
  const [initializing, setInitializing] = useState(Boolean(getToken()))

  useEffect(() => {
    let cancelled = false
    async function bootstrap() {
      if (!getToken()) {
        if (!cancelled) setInitializing(false)
        return
      }
      const session = await adminMe()
      if (cancelled) return
      if (session) {
        storeProfile(session)
        setUser(session)
      } else {
        setToken(null)
        storeProfile(null)
        setUser(null)
      }
      setInitializing(false)
    }
    void bootstrap()
    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (identifier: string, password: string) => {
    const { token, admin } = await apiAdminLogin(identifier, password)
    setToken(token)
    storeProfile(admin)
    setUser(admin)
    return admin
  }, [])

  const logout = useCallback(async () => {
    await apiAdminLogout()
    setToken(null)
    storeProfile(null)
    setUser(null)
  }, [])

  return <Ctx.Provider value={{ user, initializing, login, logout }}>{children}</Ctx.Provider>
}

export function useAuth() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAuth outside provider')
  return ctx
}
