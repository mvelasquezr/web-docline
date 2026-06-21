import { api } from './api'

/** Registro genérico devuelto por SICE (nombres de campo reales del legacy). */
export type RegistroSice = Record<string, string | number | null | undefined>

interface DataResp<T> {
  data: T
}

/** Municipios de un estado (para el filtro estado → municipio → aula taller). */
export async function getMunicipios(
  estado: string
): Promise<Array<{ codigo: string; nombre: string }>> {
  const { data } = await api.get<DataResp<Array<{ codigo: string; nombre: string }>>>(
    '/catalogos/ubicaciones',
    { params: { tipo: 'municipio', padre: estado } }
  )
  return data.data ?? []
}

/** Períodos del docente (tPeriodo/buscarPerDoc). */
export async function getPeriodos(sede: string): Promise<RegistroSice[]> {
  const { data } = await api.get<DataResp<RegistroSice[]>>('/notas/periodos', { params: { sede } })
  return data.data ?? []
}

/** Módulos/unidades del docente en un período (tPlanificacion/matDoc). */
export async function getMaterias(periodo: string): Promise<RegistroSice[]> {
  const { data } = await api.get<DataResp<RegistroSice[]>>('/notas/materias', {
    params: { periodo },
  })
  return data.data ?? []
}

/** Secciones del docente para un módulo/período (tNota/buscarSecc). */
export async function getSecciones(periodo: string, modulo: string): Promise<RegistroSice[]> {
  const { data } = await api.get<DataResp<RegistroSice[]>>('/notas/secciones', {
    params: { periodo, modulo },
  })
  return data.data ?? []
}

/** Página de secciones del docente (listado paginado + búsqueda server-side). */
export interface SeccionesDocentePage {
  data: RegistroSice[]
  total: number
  page: number
  step: number
}

/** Lista las secciones del docente logueado (GET /notas/secciones-docente). */
export async function getSeccionesDocente(params: {
  sede?: string
  q?: string
  page?: number
  step?: number
}): Promise<SeccionesDocentePage> {
  const { data } = await api.get<SeccionesDocentePage>('/notas/secciones-docente', { params })
  return {
    data: data.data ?? [],
    total: data.total ?? 0,
    page: data.page ?? 1,
    step: data.step ?? 20,
  }
}

/** Estudiantes + notas de una sección (tNota/buscar). */
export async function getEstudiantes(params: {
  periodo: string
  modulo: string
  seccion: string
  sede: string
}): Promise<RegistroSice[]> {
  const { data } = await api.get<DataResp<RegistroSice[]>>('/notas/estudiantes', { params })
  return data.data ?? []
}

/** Guarda el acta (tNota/guardar). `valores` = "cod_inscripcion,NN;cod_inscripcion,NN". */
export async function guardarNotas(payload: {
  periodo: string
  periodotxt: string
  modulo: string
  seccion: string
  sede: string
  valores: string
}): Promise<unknown[]> {
  const { data } = await api.post<DataResp<unknown[]>>('/notas/guardar', payload)
  return data.data ?? []
}

/** Nómina/acta de notas (NOTAS DEFINITIVAS) de una sección, en PDF base64. */
export async function imprimirNomina(params: {
  periodo: string
  periodotxt: string
  modulo: string
  seccion: string
  sede: string
}): Promise<string> {
  const { data } = await api.get<{ pdf_base64: string }>('/notas/nomina', { params })
  return data.pdf_base64 ?? ''
}

/** Tipos de reporte del docente por sección. */
export type ReporteTipo = 'acta' | 'nomina_pdf' | 'nomina_excel' | 'cortes'

export interface ReporteSeccion {
  filename: string
  mime: string
  base64: string
}

/** Genera un reporte del docente por sección (acta/nómina PDF/Excel/cortes). */
export async function generarReporte(params: {
  tipo: ReporteTipo
  periodo: string
  periodotxt: string
  modulo: string
  seccion: string
  sede: string
}): Promise<ReporteSeccion> {
  const { data } = await api.get<ReporteSeccion>('/notas/reporte', { params })
  return { filename: data.filename ?? 'reporte', mime: data.mime ?? '', base64: data.base64 ?? '' }
}

/** ¿El periodo de la sección admite carga/modificación de notas (cierre de periodos)? */
export async function getPermisoPeriodo(params: {
  sede: string
  periodotxt: string
  modulo: string
}): Promise<boolean> {
  const { data } = await api.get<{ puede_cargar: boolean }>('/notas/permiso-periodo', { params })
  return data.puede_cargar ?? false
}

/** Toma el primer valor presente entre varias claves candidatas. */
export function campo(r: RegistroSice, ...claves: string[]): string {
  for (const k of claves) {
    const v = r[k]
    if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim()
  }
  return ''
}

/** El `codigo` de materia viene como "cod_uc- -periodo"; extrae el módulo (cod_uc). */
export function moduloDeCodigo(codigo: string): string {
  return codigo.split('-')[0].trim()
}
