import { AxiosError } from 'axios'

interface ApiErrorBody {
  mensaje?: string
  errors?: Record<string, string[]>
}

/**
 * Extrae un mensaje legible a partir de un error desconocido.
 *
 * Centraliza el patrón repetido `(err as AxiosError<{mensaje?}>).response?.data?.mensaje`
 * y distingue casos de red/timeout para no mostrar siempre el mismo fallback genérico.
 * Los errores 422 de validación de Laravel no traen `mensaje`, sino `errors` (mapa
 * campo → lista de mensajes); sin este fallback esas respuestas caían siempre al genérico.
 */
export function mensajeDeError(err: unknown, fallback: string): string {
  if (err instanceof AxiosError) {
    const data = err.response?.data as ApiErrorBody | undefined
    if (data?.mensaje) return data.mensaje
    if (data?.errors) {
      const mensajes = Object.values(data.errors).flat()
      if (mensajes.length) return mensajes.join(' ')
    }
    if (err.code === 'ECONNABORTED') return 'La solicitud tardó demasiado. Intente de nuevo.'
    if (err.code === 'ERR_NETWORK') return 'No hay conexión con el servidor. Verifique su red.'
  }
  return fallback
}
