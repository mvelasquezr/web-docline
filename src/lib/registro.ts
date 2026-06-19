import { api } from './api'
import type { PersonaRegistro } from './types'

/**
 * Consulta la identidad de una persona por cédula para confirmarla antes de registrar.
 * GET /registro/persona/{cedula} (público). Lanza si no existe (404) o error de red.
 */
export async function buscarPersonaRegistro(cedula: string): Promise<PersonaRegistro> {
  const { data } = await api.get<{ data: PersonaRegistro }>(`/registro/persona/${cedula}`)
  return data.data
}

/** Data URL de la foto de confirmación, o null. */
export function fotoDataUrl(foto: PersonaRegistro['foto']): string | null {
  return foto ? `data:${foto.mime};base64,${foto.base64}` : null
}
