import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { ACCESS_KEY, api, authEvents, tokenStore } from './api'
import type { ApiData, CuentaDTO, LoginResponse } from './types'

interface AuthState {
  cuenta: CuentaDTO | null
  cargando: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  refrescarCuenta: () => Promise<void>
}

const AuthContext = createContext<AuthState | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [cuenta, setCuenta] = useState<CuentaDTO | null>(null)
  const [cargando, setCargando] = useState(true)

  async function refrescarCuenta() {
    if (!tokenStore.access) {
      setCuenta(null)
      return
    }
    try {
      const { data } = await api.get<ApiData<CuentaDTO>>('/auth/me')
      setCuenta(data.data)
    } catch {
      setCuenta(null)
    }
  }

  useEffect(() => {
    let activo = true

    // Carga inicial sin setState síncrono en el cuerpo del efecto: si no hay
    // token, `cuenta` ya es null por defecto; el resto ocurre en callbacks async.
    const cargarSesion = async () => {
      if (!tokenStore.access) return
      try {
        const { data } = await api.get<ApiData<CuentaDTO>>('/auth/me')
        if (activo) setCuenta(data.data)
      } catch {
        if (activo) setCuenta(null)
      }
    }
    void cargarSesion().finally(() => activo && setCargando(false))

    const onLogout = () => setCuenta(null)
    authEvents.addEventListener('logout', onLogout)

    // Sincroniza el cierre de sesión entre pestañas: el evento `storage` solo
    // se dispara en las otras pestañas cuando una elimina el token de acceso.
    const onStorage = (e: StorageEvent) => {
      if (e.key === ACCESS_KEY && !e.newValue) setCuenta(null)
    }
    window.addEventListener('storage', onStorage)

    return () => {
      activo = false
      authEvents.removeEventListener('logout', onLogout)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  async function login(email: string, password: string) {
    const { data } = await api.post<LoginResponse>('/auth/login', { email, password })
    tokenStore.set(data.access_token, data.refresh_token)
    // El login devuelve `directorio`; se usa de inmediato y /auth/me lo confirma.
    if (data.directorio) {
      setCuenta(data.directorio)
    } else {
      await refrescarCuenta()
    }
  }

  async function logout() {
    try {
      await api.post('/auth/logout')
    } catch {
      /* ignora */
    }
    tokenStore.clear()
    setCuenta(null)
  }

  return (
    <AuthContext.Provider value={{ cuenta, cargando, login, logout, refrescarCuenta }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}
