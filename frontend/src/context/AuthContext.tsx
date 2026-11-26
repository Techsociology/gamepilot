import React, { createContext, useContext, useState, useEffect } from 'react'
import type { User } from '../types'
import type { RegisterOptions } from '../data/DataProvider'
import { dataProvider } from '../data'
import { setUnauthorizedHandler } from '../data/SelfHostedApiProvider'

type AuthCtx = {
  user: User | null
  updateSession: (patch: Partial<User>, token?: string) => void
  login(identifier: string, password: string): Promise<void>
  register(opts: RegisterOptions): Promise<void>
  logout(): void
  setSession(user: User, token: string): void
}
const Ctx = createContext<AuthCtx>(null as any)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try { return JSON.parse(localStorage.getItem('gp_user') || 'null') } catch { return null }
  })
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('gp_token'))

  useEffect(() => {
    if (user) localStorage.setItem('gp_user', JSON.stringify(user))
    else localStorage.removeItem('gp_user')
  }, [user])

  useEffect(() => {
    if (token) localStorage.setItem('gp_token', token)
    else localStorage.removeItem('gp_token')
  }, [token])

  // Clear expired or revoked sessions.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      localStorage.removeItem('gp_token'); localStorage.removeItem('gp_user')
      setUser(null); setToken(null)
      if (!window.location.pathname.startsWith('/login')) window.location.assign('/login?expired=1')
    })
    return () => setUnauthorizedHandler(null)
  }, [])

  const login = async (identifier: string, password: string) => {
    const r = await dataProvider.login(identifier, password)
    localStorage.setItem('gp_token', r.token)
    setUser(r.user); setToken(r.token)
  }

  const register = async (opts: RegisterOptions) => {
    const r = await dataProvider.register(opts)
    localStorage.setItem('gp_token', r.token)
    setUser(r.user); setToken(r.token)
  }

  const logout = () => { setUser(null); setToken(null) }

  const setSession = (u: User, t: string) => { localStorage.setItem('gp_token', t); setUser(u); setToken(t) }

  const updateSession = (patch: Partial<User>, newToken?: string) => {
    setUser(u => (u ? { ...u, ...patch } : u))
    if (newToken) {
      // Save the new token before child effects run.
      localStorage.setItem('gp_token', newToken)
      setToken(newToken)
    }
  }

  return <Ctx.Provider value={{ user, updateSession, login, register, logout, setSession }}>{children}</Ctx.Provider>
}
