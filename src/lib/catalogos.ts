import { api } from './api'

export interface Estado {
  codigo: string
  nombre: string
}

/** Opción genérica {value,label} para los <Select> de docline-ui. */
export interface Opcion {
  value: string
  label: string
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

/** Etnias (codigo_etnia → nombre_etnia). */
export async function getEtnias(): Promise<Opcion[]> {
  const { data } =
    await api.get<DataResp<Array<{ codigo_etnia?: string | number; nombre_etnia?: string }>>>(
      '/catalogos/etnias'
    )
  return (data.data ?? []).map((e) => ({
    value: String(e.codigo_etnia ?? '').trim(),
    label: e.nombre_etnia ?? '',
  }))
}

/** Discapacidades (cod_discapacidad → descrip_discapacidad). */
export async function getDiscapacidades(): Promise<Opcion[]> {
  const { data } = await api.get<
    DataResp<Array<{ cod_discapacidad?: string | number; descrip_discapacidad?: string }>>
  >('/catalogos/discapacidades')
  return (data.data ?? []).map((d) => ({
    value: String(d.cod_discapacidad ?? '').trim(),
    label: d.descrip_discapacidad ?? '',
  }))
}

/** Estados civiles (cod_estado_civil → nombre). */
export async function getEstadosCiviles(sede = '1'): Promise<Opcion[]> {
  const { data } = await api.get<
    DataResp<Array<{ cod_estado_civil?: string | number; nombre?: string }>>
  >('/catalogos/estado-civil', { params: { sede } })
  return (data.data ?? []).map((x) => ({
    value: String(x.cod_estado_civil ?? '').trim(),
    label: x.nombre ?? '',
  }))
}

/** Tipos de institución (cod_tipo_institucion → nombre). */
export async function getTiposInstitucion(sede = '1'): Promise<Opcion[]> {
  const { data } = await api.get<
    DataResp<Array<{ cod_tipo_institucion?: string | number; nombre?: string }>>
  >('/catalogos/tipos-institucion', { params: { sede } })
  return (data.data ?? []).map((x) => ({
    value: String(x.cod_tipo_institucion ?? '').trim(),
    label: x.nombre ?? '',
  }))
}

/** Especialidades docentes (cod_especialidad → nombre, agrupable por nivel). */
export async function getEspecialidades(sede = '1'): Promise<Opcion[]> {
  const { data } = await api.get<
    DataResp<Array<{ cod_especialidad?: string | number; nombre?: string; nivel?: string }>>
  >('/catalogos/especialidades-docentes', { params: { sede } })
  return (data.data ?? []).map((x) => ({
    value: String(x.cod_especialidad ?? '').trim(),
    label: x.nivel ? `${x.nivel} — ${x.nombre ?? ''}` : (x.nombre ?? '').trim(),
  }))
}

/**
 * Ubicaciones encadenadas (estado→municipio→parroquia). El backend acepta
 * tipo=estado|municipio|parroquia|pais y un `padre` (código superior).
 */
export async function getUbicaciones(
  tipo: 'estado' | 'municipio' | 'parroquia' | 'pais',
  padre?: string
): Promise<Opcion[]> {
  const { data } = await api.get<DataResp<Estado[]>>('/catalogos/ubicaciones', {
    params: padre ? { tipo, padre } : { tipo },
  })
  return (data.data ?? []).map((u) => ({
    value: String(u.codigo ?? '').trim(),
    label: u.nombre ?? '',
  }))
}
