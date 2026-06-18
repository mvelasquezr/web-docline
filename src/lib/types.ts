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
  estado_cuenta?: number
  foto_url: string | null
  es_estudiante: boolean
  es_docente: boolean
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
  palabras_candidatas: string[]
  confirmacion_token?: string
}

export interface RecuperacionIniciarResponse {
  reto_token: string
  palabras: string[]
}

export interface RecuperacionVerificarResponse {
  reset_token: string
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
