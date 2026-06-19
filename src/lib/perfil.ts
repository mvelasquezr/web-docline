import { api } from './api'

/**
 * Foto del usuario autenticado como data URL (base64), o null si no tiene.
 * GET /perfil/foto — la foto NO se expone por URL pública; se sirve en base64.
 */
export async function getFotoDataUrl(): Promise<string | null> {
  try {
    const { data } = await api.get<{ data: { mime: string; foto_base64: string } }>('/perfil/foto')
    if (!data.data?.foto_base64) return null
    return `data:${data.data.mime};base64,${data.data.foto_base64}`
  } catch {
    // 404 (sin foto) u otro error → sin imagen.
    return null
  }
}
