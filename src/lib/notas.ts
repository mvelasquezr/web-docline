import { api } from './api'

/** Registro genérico devuelto por SICE (los nombres de campo varían según la operación legacy). */
export type RegistroSice = Record<string, string | number | null | undefined>

interface DataResp<T> {
  data: T
}

/** Períodos en los que el docente tiene carga (buscarPerDoc). */
export async function getPeriodos(sede: string): Promise<RegistroSice[]> {
  const { data } = await api.get<DataResp<RegistroSice[]>>('/notas/periodos', { params: { sede } })
  return data.data ?? []
}

/** Materias/secciones del docente en el período (matDoc). */
export async function getMaterias(periodo: string): Promise<RegistroSice[]> {
  const { data } = await api.get<DataResp<RegistroSice[]>>('/notas/materias', {
    params: { periodo },
  })
  return data.data ?? []
}

/** Estudiantes de una sección/módulo (buscarEstudiantes). */
export async function getEstudiantes(
  modulo: string,
  seccion: string,
  periodo: string
): Promise<RegistroSice[]> {
  const { data } = await api.get<DataResp<RegistroSice[]>>('/notas/estudiantes', {
    params: { modulo, seccion, periodo },
  })
  return data.data ?? []
}

export interface NotaItem {
  cedula: string
  nota: string | number
}

/** Guarda el acta de calificaciones (guardarNotas). */
export async function guardarNotas(payload: {
  periodo: string
  seccion: string
  modulo?: string
  notas: NotaItem[]
}): Promise<RegistroSice> {
  const { data } = await api.post<DataResp<RegistroSice>>('/notas/guardar', payload)
  return data.data ?? {}
}

/** Toma el primer valor presente entre varias claves candidatas (los nombres legacy varían). */
export function campo(r: RegistroSice, ...claves: string[]): string {
  for (const k of claves) {
    const v = r[k]
    if (v !== undefined && v !== null && String(v) !== '') return String(v)
  }
  return ''
}
