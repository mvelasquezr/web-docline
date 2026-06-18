import { api } from './api'

/** Campos «otros datos» que devuelve SICE (consultarDataEstudiante → data[1].otros). */
export interface OtrosDatos {
  fec_nac_estudiante?: string
  tel_cel_estudiante?: string
  tel_hab_estudiante?: string
  tel_esp_estudiante?: string
  email?: string
  codigo_etnia?: string
  cod_discapacidad?: string
  sex_estudiante?: string
  lic_pro_estudiante?: string
  codest_l?: string
  codmun_l?: string
  codpar_l?: string
}

/** Formulario editable del expediente (nombres = los que espera el PUT /estudiante/datos). */
export interface ExpedienteForm {
  sexo: string
  email: string
  tlfcel: string
  tlf: string
  tlfop: string
  fecha_otro: string
  etnia: string
  discapacidad: string
  liceo: string
  nacionalidad: string
  pais_est: string
  est_mun: string
  ciudad_parro: string
  txdir_nac: string
}

export const EXPEDIENTE_VACIO: ExpedienteForm = {
  sexo: '',
  email: '',
  tlfcel: '',
  tlf: '',
  tlfop: '',
  fecha_otro: '',
  etnia: '',
  discapacidad: '',
  liceo: '',
  nacionalidad: '',
  pais_est: '',
  est_mun: '',
  ciudad_parro: '',
  txdir_nac: '',
}

/** Consulta el expediente y lo mapea al formulario editable. GET /estudiante/datos. */
export async function getExpediente(): Promise<ExpedienteForm> {
  const { data } = await api.get<{ data: unknown }>('/estudiante/datos')
  const arr = Array.isArray(data.data) ? data.data : []
  const otros: OtrosDatos =
    (arr.find((x) => x && typeof x === 'object' && 'otros' in x) as { otros?: OtrosDatos })
      ?.otros ?? {}
  return {
    ...EXPEDIENTE_VACIO,
    sexo: otros.sex_estudiante ?? '',
    email: otros.email ?? '',
    tlfcel: otros.tel_cel_estudiante ?? '',
    tlf: otros.tel_hab_estudiante ?? '',
    tlfop: otros.tel_esp_estudiante ?? '',
    fecha_otro: otros.fec_nac_estudiante ?? '',
    etnia: otros.codigo_etnia ?? '',
    discapacidad: otros.cod_discapacidad ?? '',
    liceo: otros.lic_pro_estudiante ?? '',
  }
}

/** Guarda el expediente. PUT /estudiante/datos (allowlist en backend). */
export async function guardarExpediente(form: ExpedienteForm): Promise<boolean> {
  const { data } = await api.put<{ actualizado: boolean }>('/estudiante/datos', form)
  return data.actualizado === true
}
