/** Descarga un archivo recibido en base64 desde el API con su mime. */
export function descargarBase64(base64: string, nombre: string, mime = 'application/pdf') {
  const bin = atob(base64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  const blob = new Blob([bytes], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  a.click()
  URL.revokeObjectURL(url)
}

/** Descarga un PDF recibido en base64 desde el API. */
export function descargarPdfBase64(base64: string, nombre: string) {
  descargarBase64(base64, nombre, 'application/pdf')
}
