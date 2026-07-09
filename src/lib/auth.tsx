import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, authEvents } from './api'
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
    try {
      const { data } = await api.get<ApiData<CuentaDTO>>('/auth/me')
      setCuenta(data.data)
    } catch {
      setCuenta(null)
    }
  }

  useEffect(() => {
    let activo = true

    // Carga inicial: verifica la sesión consultando /auth/me.
    // La cookie HttpOnly se envía automáticamente; 200 → autenticado, 401 → sin sesión.
    const cargarSesion = async () => {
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

    return () => {
      activo = false
      authEvents.removeEventListener('logout', onLogout)
    }
  }, [])

  async function login(email: string, password: string) {
    const { data } = await api.post<LoginResponse>('/auth/login', { email, password })
    // Las cookies de acceso y refresco las establece el servidor en la respuesta.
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
    // El servidor invalida la cookie; solo limpiamos el estado local.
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
