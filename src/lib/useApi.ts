import { useCallback, useState } from 'react'
import { mensajeDeError } from './parseError'

/**
 * Encapsula el patrón repetido de llamada al API: estado de carga, captura de
 * error con `mensajeDeError`, y limpieza. `ejecutar` devuelve el resultado o
 * `undefined` si la llamada falló (en cuyo caso `error` queda poblado).
 */
export function useApi() {
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  const ejecutar = useCallback(
    async <T>(fn: () => Promise<T>, fallback: string): Promise<T | undefined> => {
      setCargando(true)
      setError('')
      try {
        return await fn()
      } catch (err) {
        setError(mensajeDeError(err, fallback))
        return undefined
      } finally {
        setCargando(false)
      }
    },
    []
  )

  return { cargando, error, setError, ejecutar }
}
