import { api } from './api'

/**
 * Campos «otros datos» que devuelve SICE (consultarDataEstudiante → data[1].otros).
 * Son las columnas de `otrosdatosestudiante` (select *), por lo que los nombres
 * coinciden con la tabla legacy.
 */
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
  // ficha extendida (extraOtrosDatos)
  cod_estado_civil?: string | number
  afrodescendiente?: string
  afro_especifique?: string
  multimodal?: string
  internet?: string
  internet_tipos?: string
  dispositivo?: string
  dispositivo_tipos?: string
  trabajador_educacion?: string
  comuna?: string
  lugar_institucion?: string
  cod_tipo_institucion?: string | number
  cargo?: string
  tipo_cargo?: string
  cod_especialidad?: string | number
  titulo_pregrado?: string
  institucion_pregrado?: string
  ano_pregrado?: string | number
  titulo_postgrado?: string
  institucion_postgrado?: string
  ano_postgrado?: string | number
  contacto_emergencia_nombre?: string
  contacto_emergencia_tlf?: string
  // mostrados como solo-lectura (no editables vía el PUT)
  condicion_residencia?: string
  beca_estudiante?: string
  privado_libertad?: string
}

/** Ubicación (tipo_ubic N/H/O): cada fila trae codpai/codest/codmun/codpar/tx_direccion. */
interface Ubicacion {
  codpai?: string
  codest?: string
  codmun?: string
  codpar?: string
  tx_direccion?: string
}

/** Datos académicos de solo-lectura (consultarDataEstudiante → data[0]). */
export interface DatosAcademicos {
  nom_mencion: string
  des_condicion: string
  cod_sede: string
  periodo_ingreso: string
  rusnies: string
  instruccion: string
}

/** Formulario editable del expediente (nombres = los que espera el PUT /estudiante/datos). */
export interface ExpedienteForm {
  // datos personales
  sexo: string
  email: string
  tlfcel: string
  tlf: string
  tlfop: string
  fecha_otro: string
  etnia: string
  discapacidad: string
  liceo: string
  cod_estado_civil: string
  afrodescendiente: string
  afro_especifique: string
  // ubicación de nacimiento
  nacionalidad: string
  pais_est: string
  est_mun: string
  ciudad_parro: string
  txdir_nac: string
  // ubicación de habitación
  est_hab: string
  mun_hab: string
  parro_hab: string
  txdir_hab: string
  // ubicación opcional
  est_op: string
  mun_op: string
  parro_op: string
  txdir_op: string
  // datos laborales / acceso tecnológico
  trabajador_educacion: string
  comuna: string
  lugar_trabajo: string
  cod_tipo_institucion: string
  cargo: string
  tipo_cargo: string
  cod_especialidad: string
  multimodal: string
  internet: string
  internet_tipos: string
  dispositivo: string
  dispositivo_tipos: string
  // acreditación académica
  titulo_pregrado: string
  institucion_pregrado: string
  ano_pregrado: string
  titulo_postgrado: string
  institucion_postgrado: string
  ano_postgrado: string
  // contacto de emergencia
  contacto_emergencia_nombre: string
  contacto_emergencia_tlf: string
  // solo-lectura
  condicion_residencia: string
  beca_estudiante: string
  privado_libertad: string
  academicos: DatosAcademicos
}

export const ACADEMICOS_VACIO: DatosAcademicos = {
  nom_mencion: '',
  des_condicion: '',
  cod_sede: '',
  periodo_ingreso: '',
  rusnies: '',
  instruccion: '',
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
  cod_estado_civil: '',
  afrodescendiente: '',
  afro_especifique: '',
  nacionalidad: '',
  pais_est: '',
  est_mun: '',
  ciudad_parro: '',
  txdir_nac: '',
  est_hab: '',
  mun_hab: '',
  parro_hab: '',
  txdir_hab: '',
  est_op: '',
  mun_op: '',
  parro_op: '',
  txdir_op: '',
  trabajador_educacion: '',
  comuna: '',
  lugar_trabajo: '',
  cod_tipo_institucion: '',
  cargo: '',
  tipo_cargo: '',
  cod_especialidad: '',
  multimodal: '',
  internet: '',
  internet_tipos: '',
  dispositivo: '',
  dispositivo_tipos: '',
  titulo_pregrado: '',
  institucion_pregrado: '',
  ano_pregrado: '',
  titulo_postgrado: '',
  institucion_postgrado: '',
  ano_postgrado: '',
  contacto_emergencia_nombre: '',
  contacto_emergencia_tlf: '',
  condicion_residencia: '',
  beca_estudiante: '',
  privado_libertad: '',
  academicos: ACADEMICOS_VACIO,
}

// Recorta espacios: muchos códigos de SICE son char(N) con relleno (p. ej. '0 '),
// que no casarían con el value (sin relleno) de las opciones del select.
const str = (v: string | number | null | undefined): string =>
  v === null || v === undefined ? '' : String(v).trim()

/** Normaliza un valor de ubicación: SICE entrega `0` (número) cuando no hay fila. */
function ubic(v: unknown): Ubicacion {
  return v && typeof v === 'object' ? v : {}
}

/** Consulta el expediente y lo mapea al formulario editable. GET /estudiante/datos. */
export async function getExpediente(): Promise<ExpedienteForm> {
  const { data } = await api.get<{ data: unknown }>('/estudiante/datos')
  const arr = Array.isArray(data.data) ? data.data : []

  // data[0] = ficha académica; data[1] = { otros, uNacimiento, uHabitacion, uOpcional }.
  const academico = (arr[0] && typeof arr[0] === 'object' ? arr[0] : {}) as Partial<
    Record<keyof DatosAcademicos, string | number>
  >
  const bundle =
    (arr.find((x) => x && typeof x === 'object' && 'otros' in x) as {
      otros?: OtrosDatos
      uNacimiento?: unknown
      uHabitacion?: unknown
      uOpcional?: unknown
    }) ?? {}
  const otros: OtrosDatos = bundle.otros ?? {}
  const uNac = ubic(bundle.uNacimiento)
  const uHab = ubic(bundle.uHabitacion)
  const uOpc = ubic(bundle.uOpcional)

  return {
    ...EXPEDIENTE_VACIO,
    // datos personales
    sexo: str(otros.sex_estudiante),
    email: str(otros.email),
    tlfcel: str(otros.tel_cel_estudiante),
    tlf: str(otros.tel_hab_estudiante),
    tlfop: str(otros.tel_esp_estudiante),
    fecha_otro: str(otros.fec_nac_estudiante),
    etnia: str(otros.codigo_etnia),
    discapacidad: str(otros.cod_discapacidad),
    liceo: str(otros.lic_pro_estudiante),
    cod_estado_civil: str(otros.cod_estado_civil),
    afrodescendiente: str(otros.afrodescendiente),
    afro_especifique: str(otros.afro_especifique),
    // nacionalidad derivada del país de la ubicación de nacimiento (058 = Venezuela)
    nacionalidad: uNac.codpai ? (str(uNac.codpai) === '058' ? 'VENEZOLANO' : 'EXTRANJERO') : '',
    // ubicación de nacimiento
    pais_est: str(uNac.codest),
    est_mun: str(uNac.codmun),
    ciudad_parro: str(uNac.codpar),
    txdir_nac: str(uNac.tx_direccion),
    // ubicación de habitación
    est_hab: str(uHab.codest),
    mun_hab: str(uHab.codmun),
    parro_hab: str(uHab.codpar),
    txdir_hab: str(uHab.tx_direccion),
    // ubicación opcional
    est_op: str(uOpc.codest),
    mun_op: str(uOpc.codmun),
    parro_op: str(uOpc.codpar),
    txdir_op: str(uOpc.tx_direccion),
    // datos laborales / acceso tecnológico
    trabajador_educacion: str(otros.trabajador_educacion),
    comuna: str(otros.comuna),
    lugar_trabajo: str(otros.lugar_institucion),
    cod_tipo_institucion: str(otros.cod_tipo_institucion),
    cargo: str(otros.cargo),
    tipo_cargo: str(otros.tipo_cargo),
    cod_especialidad: str(otros.cod_especialidad),
    multimodal: str(otros.multimodal),
    internet: str(otros.internet),
    internet_tipos: str(otros.internet_tipos),
    dispositivo: str(otros.dispositivo),
    dispositivo_tipos: str(otros.dispositivo_tipos),
    // acreditación académica
    titulo_pregrado: str(otros.titulo_pregrado),
    institucion_pregrado: str(otros.institucion_pregrado),
    ano_pregrado: str(otros.ano_pregrado),
    titulo_postgrado: str(otros.titulo_postgrado),
    institucion_postgrado: str(otros.institucion_postgrado),
    ano_postgrado: str(otros.ano_postgrado),
    // contacto de emergencia
    contacto_emergencia_nombre: str(otros.contacto_emergencia_nombre),
    contacto_emergencia_tlf: str(otros.contacto_emergencia_tlf),
    // solo-lectura
    condicion_residencia: str(otros.condicion_residencia),
    beca_estudiante: str(otros.beca_estudiante),
    privado_libertad: str(otros.privado_libertad),
    academicos: {
      nom_mencion: str(academico.nom_mencion),
      des_condicion: str(academico.des_condicion),
      cod_sede: str(academico.cod_sede),
      periodo_ingreso: str(academico.periodo_ingreso),
      rusnies: str(academico.rusnies),
      instruccion: str(academico.instruccion),
    },
  }
}

/**
 * Guarda el expediente. PUT /estudiante/datos. Sólo se envían los campos que el
 * backend acepta en su allowlist (refleja lo que el legacy actualizarDatosOnline
 * realmente escribe). Los campos solo-lectura y los derivados (academicos) se omiten.
 */
export async function guardarExpediente(form: ExpedienteForm): Promise<boolean> {
  const payload = {
    // datos personales
    sexo: form.sexo,
    email: form.email,
    tlfcel: form.tlfcel,
    tlf: form.tlf,
    tlfop: form.tlfop,
    fecha_otro: form.fecha_otro,
    etnia: form.etnia,
    discapacidad: form.discapacidad,
    liceo: form.liceo,
    cod_estado_civil: form.cod_estado_civil,
    afrodescendiente: form.afrodescendiente,
    afro_especifique: form.afro_especifique,
    // ubicación de nacimiento
    nacionalidad: form.nacionalidad,
    pais_est: form.pais_est,
    est_mun: form.est_mun,
    ciudad_parro: form.ciudad_parro,
    txdir_nac: form.txdir_nac,
    // ubicación de habitación
    est_hab: form.est_hab,
    mun_hab: form.mun_hab,
    parro_hab: form.parro_hab,
    txdir_hab: form.txdir_hab,
    // ubicación opcional
    est_op: form.est_op,
    mun_op: form.mun_op,
    parro_op: form.parro_op,
    txdir_op: form.txdir_op,
    // datos laborales / acceso tecnológico
    trabajador_educacion: form.trabajador_educacion,
    comuna: form.comuna,
    lugar_institucion: form.lugar_trabajo,
    cod_tipo_institucion: form.cod_tipo_institucion,
    cargo: form.cargo,
    tipo_cargo: form.tipo_cargo,
    cod_especialidad: form.cod_especialidad,
    multimodal: form.multimodal,
    internet: form.internet,
    internet_tipos: form.internet_tipos,
    dispositivo: form.dispositivo,
    dispositivo_tipos: form.dispositivo_tipos,
    // acreditación académica
    titulo_pregrado: form.titulo_pregrado,
    institucion_pregrado: form.institucion_pregrado,
    ano_pregrado: form.ano_pregrado,
    titulo_postgrado: form.titulo_postgrado,
    institucion_postgrado: form.institucion_postgrado,
    ano_postgrado: form.ano_postgrado,
    // contacto de emergencia
    contacto_emergencia_nombre: form.contacto_emergencia_nombre,
    contacto_emergencia_tlf: form.contacto_emergencia_tlf,
  }
  const { data } = await api.put<{ actualizado: boolean }>('/estudiante/datos', payload)
  return data.actualizado === true
}
