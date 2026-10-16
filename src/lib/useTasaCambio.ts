import { useEffect, useState } from 'react'
import { getTasaCambioOficial, type TasaCambioDTO } from './tasaCambio'

export interface EstadoTasaCambio {
  tasa: TasaCambioDTO | null
  cargando: boolean
  error: string
  recargar: () => void
}

/** Carga la tasa oficial BCV del día una vez, con estado de carga/error y reintento. */
export function useTasaCambio(): EstadoTasaCambio {
  const [tasa, setTasa] = useState<TasaCambioDTO | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    let cancelado = false
    getTasaCambioOficial()
      .then((d) => {
        if (!cancelado) setTasa(d)
      })
      .catch(() => {
        if (!cancelado) setError('No se pudo obtener la tasa de cambio del día.')
      })
      .finally(() => {
        if (!cancelado) setCargando(false)
      })
    return () => {
      cancelado = true
    }
  }, [intento])

  function recargar() {
    setCargando(true)
    setError('')
    setIntento((n) => n + 1)
  }

  return { tasa, cargando, error, recargar }
}
