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

export interface CuentaDTO {
  id: number
  email: string
  estado: number
  persona?: PersonaDTO
}

export interface LoginResponse {
  access_token: string
  refresh_token: string
  token_type: string
  expires_in: number
  cuenta: CuentaDTO
}
