import { api } from './api'

/** Fila de unidad curricular inscrita (apiv2 PersonService::inscripcionEstudiante). */
export interface AsignaturaInscrita {
  cod_uni_cirricularpnf?: string
  codigo_uni_curricularpnf?: string
  descripcion_materia?: string
  seccion?: string | number
  uni_cre_curricularpnf?: string | number
  cod_trayectopnf?: string | number
  cod_trimestrepnf?: string | number
  /** Sólo en la primera fila. */
  promedio?: string | number | null
  creditos_aprobados?: string | number | null
}

/** Consulta la inscripción vigente del estudiante autenticado. GET /inscripcion. */
export async function getInscripcion(): Promise<AsignaturaInscrita[]> {
  const { data } = await api.get<{ data: AsignaturaInscrita[] }>('/inscripcion')
  return Array.isArray(data.data) ? data.data : []
}
