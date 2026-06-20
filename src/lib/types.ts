export interface PersonaDTO {
  id: number
  cedula: string
  nombres: string
  apellidos: string
  tipo: number
  status: number
  foto_url: string | null
  es_estudiante: boolean
  es_docente: boolean
}

/** Cuenta/identidad del directorio. El backend la devuelve PLANA (sin envoltura
 * `persona`): /auth/me → { data: CuentaDTO }, login → { directorio: CuentaDTO }. */
export interface CuentaDTO {
  id: number
  cedula: string
  nombres: string
  apellidos: string
  correo: string
  tipo: number
  /** Arrays alineados por rol (un elemento por rol que compone `tipo`). */
  type_str?: string[]
  status_str?: string[]
  estado?: number[]
  /** Departamento/mención por rol (alineado con type_str). */
  adicional?: (string | null)[]
  estado_cuenta?: number
  foto_url: string | null
  /** Estudiante con inscripción vigente (base 1). El graduado NO cuenta aquí. */
  es_estudiante: boolean
  /** Egresado (base 11): solo récord de notas por trayecto/trimestre. */
  es_graduado?: boolean
  es_docente: boolean
  /** Tiene algún componente de personal (obrero/administrativo/docente/jubilado). */
  es_trabajador?: boolean
  /** Compat: no lo envía el backend; se mantiene opcional. */
  email?: string
  persona?: PersonaDTO
}

/** Envoltura común de respuestas `{ data: ... }` del API. */
export interface ApiData<T> {
  data: T
}

export interface LoginResponse {
  access_token: string
  refresh_token: string
  token_type: string
  expires_in: number
  directorio: CuentaDTO
}

export interface RefreshResponse {
  access_token: string
  refresh_token: string
  token_type: string
  expires_in: number
}

export interface RegistroIniciarResponse {
  registro_token: string
  frase: string[]
  instruccion: string
  persona: { cedula: string; nombres: string; apellidos: string }
  confirmacion_token?: string | null
}

export interface RecuperacionIniciarResponse {
  reto_token: string
  posiciones: number[]
  banco: string[]
  instruccion: string
}

export interface RecuperacionVerificarResponse {
  reset_token: string
}

/** Identidad para la confirmación previa al registro (GET /registro/persona/{ci}). */
export interface PersonaRegistro {
  cedula: string
  nombres: string
  apellidos: string
  type_str: string[]
  ya_registrado: boolean
  foto: { mime: string; base64: string } | null
}

export interface ConstanciaItem {
  tipo: string
  codigo_publico: string
  url_verificacion: string
  fecha_emision: string
  anulada: boolean
}

export interface ConstanciaInfo {
  tipo: string
  fecha_emision: string
  titular: string
  cedula: string
}

export interface ConstanciaGenerarResponse {
  pdf_base64: string
  codigo_publico: string
}

export interface CarnetResponse {
  pdf_base64: string
}

export interface VerificarResponse {
  constancia: ConstanciaInfo
}
