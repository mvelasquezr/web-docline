import axios, { type AxiosRequestConfig } from 'axios'
import type { RefreshResponse } from './types'

export const ACCESS_KEY = 'docline.access'
const REFRESH_KEY = 'docline.refresh'

export const tokenStore = {
  get access() {
    return localStorage.getItem(ACCESS_KEY)
  },
  get refresh() {
    return localStorage.getItem(REFRESH_KEY)
  },
  set(access: string, refresh?: string) {
    localStorage.setItem(ACCESS_KEY, access)
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh)
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY)
    localStorage.removeItem(REFRESH_KEY)
  },
}

// Tiempo máximo por petición: evita que la UI quede colgada si el backend no responde.
const TIMEOUT_MS = 15000

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api/v1',
  headers: { Accept: 'application/json' },
  timeout: TIMEOUT_MS,
})

// Adjunta el access token a cada petición.
api.interceptors.request.use((config) => {
  const token = tokenStore.access
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Evento global para que el AuthContext reaccione a sesiones expiradas.
export const authEvents = new EventTarget()

let refreshing: Promise<string | null> | null = null

async function refreshAccess(): Promise<string | null> {
  const refresh = tokenStore.refresh
  if (!refresh) return null
  try {
    const { data } = await axios.post<RefreshResponse>(
      `${api.defaults.baseURL}/auth/refresh`,
      { refresh_token: refresh },
      { timeout: TIMEOUT_MS }
    )
    tokenStore.set(data.access_token, data.refresh_token)
    return data.access_token
  } catch {
    return null
  }
}

// En 401 intenta refrescar una vez; si falla, cierra sesión.
api.interceptors.response.use(
  (r) => r,
  async (error: unknown) => {
    if (axios.isAxiosError(error)) {
      const original = error.config as (AxiosRequestConfig & { _retry?: boolean }) | undefined
      const status = error.response?.status
      const url = original?.url ?? ''
      const isAuthCall = url.includes('/auth/login') || url.includes('/auth/refresh')

      if (status === 401 && original && !original._retry && !isAuthCall) {
        original._retry = true
        // Deduplica refrescos concurrentes: la promesa se limpia una sola vez al resolverse,
        // de modo que varios 401 simultáneos comparten el mismo refresh.
        refreshing ??= refreshAccess().finally(() => {
          refreshing = null
        })
        const nuevo = await refreshing
        if (nuevo) {
          original.headers = { ...original.headers, Authorization: `Bearer ${nuevo}` }
          return api(original)
        }
        tokenStore.clear()
        authEvents.dispatchEvent(new Event('logout'))
      }
    }
    return Promise.reject(error instanceof Error ? error : new Error(String(error)))
  }
)
