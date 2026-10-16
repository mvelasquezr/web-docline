import axios from 'axios'

export interface TasaCambioDTO {
  moneda: string
  fuente: string
  nombre: string
  compra: number | null
  venta: number | null
  promedio: number
  fechaActualizacion: string
}

/**
 * Tasa oficial BCV del día. Host externo al backend propio: se usa axios
 * directo (sin la baseURL de `api`).
 */
export async function getTasaCambioOficial(): Promise<TasaCambioDTO> {
  const { data } = await axios.get<TasaCambioDTO>('https://ve.dolarapi.com/v1/dolares/oficial')
  return data
}
