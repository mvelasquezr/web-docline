import { api } from './api'

export interface Estado {
  codigo: string
  nombre: string
}

/** Aula taller (sede física), con su ubicación estado/municipio. */
export interface AulaTaller {
  codigo: number | string
  nom: string
  codest: string
  codmun: string
}

interface DataResp<T> {
  data: T
}

/** Estados (entidades) para filtrar ubicaciones/aulas taller. */
export async function getEstados(): Promise<Estado[]> {
  const { data } = await api.get<DataResp<Estado[]>>('/catalogos/ubicaciones', {
    params: { tipo: 'estado' },
  })
  return data.data ?? []
}

/** Aulas taller (sedes) disponibles; cada una trae su estado/municipio. */
export async function getSedes(sede = '1'): Promise<AulaTaller[]> {
  const { data } = await api.get<DataResp<AulaTaller[]>>('/catalogos/sedes', { params: { sede } })
  return data.data ?? []
}
