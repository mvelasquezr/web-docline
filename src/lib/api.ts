import axios, { type AxiosRequestConfig } from 'axios'

// Tiempo máximo por petición: evita que la UI quede colgada si el backend no responde.
const TIMEOUT_MS = 15000

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api/v1',
  headers: { Accept: 'application/json' },
  timeout: TIMEOUT_MS,
  withCredentials: true, // Envía las HttpOnly cookies automáticamente
})

// Evento global para que el AuthContext reaccione a sesiones expiradas.
export const authEvents = new EventTarget()

let refreshing: Promise<boolean> | null = null

async function refreshAccess(): Promise<boolean> {
  try {
    // Sin cuerpo: la cookie de refresco se envía automáticamente.
    await axios.post(`${api.defaults.baseURL}/auth/refresh`, undefined, {
      timeout: TIMEOUT_MS,
      withCredentials: true,
    })
    return true
  } catch {
    return false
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
        const refreshed = await refreshing
        if (refreshed) {
          return api(original)
        }
        authEvents.dispatchEvent(new Event('logout'))
      }
    }
    return Promise.reject(error instanceof Error ? error : new Error(String(error)))
  }
)
