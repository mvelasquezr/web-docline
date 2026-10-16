import { api } from './api'

export interface ConfigInscripcion {
  hora: string
  horafin: string
}

export interface AsignaturaInscrita {
  cod_uni_cirricularpnf: string
  codigo_uni_curricularpnf: string
  descripcion_materia: string
  seccion: string | number
  uni_cre_curricularpnf: string | number
  creditosi_inscripcion: string | number
  cod_trayectopnf: string | number
  cod_trimestrepnf?: string | number
}

export interface AsignaturaDisponible {
  cod_uni_cirricularpnf: string
  codigo_uni_curricularpnf: string
  descripcion_materia: string
  uni_cre_curricularpnf: string | number
  cod_trayectopnf?: string | number
  cod_trimestrepnf?: string | number
}

export interface DatosInscripcion {
  ced_estudiante: number
  nom_estudiante: string
  cod_plan: string
  cod_sede: number
  cod_mencion: number | string
  cod_per_academico: number | string
  per_academicopnf: string
  modo: number // 1=regular (lote completo), 2=tutoría (por materia)
  inscrito: AsignaturaInscrita[]
  asig: AsignaturaDisponible[]
}

export const ERRORES_INSCRIPCION: Record<string, string> = {
  '0': 'Estudiante no registrado',
  '1': 'Estudiante no está activo',
  '-1': 'No está inscrito para el último período',
  '-2': 'Bajo estado de registrado',
  '-3': 'No cumple con los requisitos',
  '-4': 'Estudiante está retirado',
  '-5': 'Esta mención no está autorizada para inscripción',
  '-6': 'No se encuentra en la lista autorizada',
  '-7': 'Fuera de la cita autorizada',
}

/** GET /inscripcion → consultarconfinsdocline. Null si no hay período activo. */
export async function getConfigInscripcion(): Promise<ConfigInscripcion | null> {
  const { data } = await api.get<{ data: unknown[] }>('/inscripcion')
  const d = data.data
  if (!Array.isArray(d) || d.length === 0 || d[0] === 0 || d[0] === '0') return null
  return d[0] as ConfigInscripcion
}

/**
 * GET /inscripcion/buscar → BusquedaInsDocline.
 * Devuelve DatosInscripcion en éxito, o un string de código de error ('0','1','-1',…).
 */
export async function getBusquedaInscripcion(): Promise<DatosInscripcion | string> {
  const { data } = await api.get<{ data: unknown[] }>('/inscripcion/buscar')
  const d = data.data
  if (!Array.isArray(d) || d.length === 0) return '0'
  const first = d[0]
  if (typeof first === 'string' || typeof first === 'number') return String(first)
  return first as DatosInscripcion
}

export interface ParamsSecciones {
  plan: string
  unidad: string // cod_uni_cirricularpnf(s), CSV para lote o individual
  periodo: string
  sede: string
  mencion?: string
}

/** POST /inscripcion/secciones → buscaseccion. Devuelve lista o '0' sin cupo. */
export async function getSecciones(
  params: ParamsSecciones
): Promise<{ seccion: string | number }[] | '0'> {
  const { data } = await api.post<{ data: unknown }>('/inscripcion/secciones', params)
  const d = data.data
  if (d === '0' || d === 0 || (Array.isArray(d) && d.length === 0)) return '0'
  return d as { seccion: string | number }[]
}

export interface ParamsInscribir {
  plan: string
  unidadSec: string // "seccion;unidades"
  periodo: string
  sede: string
  mencion?: string
  valor: number // count de materias ya inscritas (para límite max_materias)
  ci: number | string
}

/**
 * POST /inscripcion/inscribir → Inscripcion.
 * Devuelve:
 *   AsignaturaInscrita[]  — éxito, una entrada por materia inscrita
 *   string                — código de error ('0' sin cupo, '2' límite, '-6'/'-7' cita)
 *   null                  — el legacy hizo rollback (ej. yaInscrito) sin materias ni código
 */
export interface Banco {
  cod_banco: number
  codigo: string
  nombre: string
}

/** Monto fijo de la corresponsabilidad de inscripción, en USD. */
export const PRECIO_INSCRIPCION_USD = 1

/** Datos fijos de la cuenta bancaria receptora de la UNEM. */
export const CUENTA_UNEM = {
  banco: 'Banco de Venezuela',
  cuenta: '0102-0762-2700-0007-6429',
  rif: 'G-200130776',
}

export interface ParamsPago {
  num_comprobante_pago: string
  pago_monto: string
  pago_banco_origen: number
  pago_banco_destino: number
  pago_fecha: string
  pago_tlf: string
  plan: string
  periodo: string
  sede: string
  trayecto?: number
  trimestre?: number
}

/** GET /catalogos/bancos → lista de bancos disponibles */
export async function getBancos(): Promise<Banco[]> {
  const { data } = await api.get<{ data: Banco[] }>('/catalogos/bancos')
  return data.data ?? []
}

/**
 * POST /inscripcion/pago → registra pago en SICE antes de inscribir.
 * Devuelve objeto de respuesta en éxito, o string en error.
 */
export async function postPagoInscripcion(
  params: ParamsPago
): Promise<Record<string, unknown> | string> {
  try {
    const { data } = await api.post<{ data: unknown }>('/inscripcion/pago', params)
    const d = data.data
    if (d === null || d === undefined || (Array.isArray(d) && d.length === 0)) return 'error'
    if (typeof d === 'string' || typeof d === 'number') return String(d)
    return d as Record<string, unknown>
  } catch (e: unknown) {
    const resp = (e as { response?: { data?: { error?: string } } })?.response?.data
    return resp?.error ?? 'Error al registrar el pago.'
  }
}

export async function postInscribir(
  params: ParamsInscribir
): Promise<AsignaturaInscrita[] | string | null> {
  const { data } = await api.post<{ data: unknown }>('/inscripcion/inscribir', params)
  const d = data.data
  if (d === null || d === undefined) return null
  if (typeof d === 'string' || typeof d === 'number') return String(d)
  if (Array.isArray(d) && d.length > 0 && (d[0] === 0 || typeof d[0] === 'string'))
    return String(d[0])
  if (Array.isArray(d) && d.length === 0) return null
  return d as AsignaturaInscrita[]
}
