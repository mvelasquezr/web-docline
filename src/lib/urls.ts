/**
 * Valida una URL proveniente del backend antes de usarla en un href/src.
 * Devuelve la URL normalizada solo si su esquema es http(s); en cualquier otro
 * caso (javascript:, data:, blob:, URL inválida) devuelve undefined, evitando
 * que una respuesta maliciosa del servidor inyecte código al hacer clic.
 */
export function hrefSeguro(url: string | null | undefined): string | undefined {
  if (!url) return undefined
  try {
    const parsed = new URL(url, window.location.origin)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href
    }
  } catch {
    // URL inválida: se trata como no segura.
  }
  return undefined
}
