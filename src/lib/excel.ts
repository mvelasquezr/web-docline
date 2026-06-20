/**
 * Genera y descarga un .xlsx a partir de filas (objetos clave→valor).
 * `xlsx` se importa de forma diferida para no engrosar el bundle principal.
 */
export async function descargarExcel(
  filas: Array<Record<string, string | number>>,
  archivo: string,
  hoja = 'Hoja1'
): Promise<void> {
  const XLSX = await import('xlsx')
  const ws = XLSX.utils.json_to_sheet(filas)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, hoja)
  XLSX.writeFile(wb, archivo)
}
