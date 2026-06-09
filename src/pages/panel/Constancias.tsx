import { useEffect, useState } from 'react'
import { Download, FileText, QrCode } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { api } from '@/lib/api'
import { descargarPdfBase64 } from '@/lib/descargas'
import { mensajeDeError } from '@/lib/parseError'
import { hrefSeguro } from '@/lib/urls'
import type { ApiData, ConstanciaGenerarResponse, ConstanciaItem } from '@/lib/types'

const TIPOS_ESTUDIO = [
  { id: 'estudios', label: 'Constancia de Estudios' },
  { id: 'buena_conducta', label: 'Buena Conducta' },
  { id: 'inscripcion', label: 'Constancia de Inscripción' },
  { id: 'notas', label: 'Notas Definitivas' },
]

async function obtenerConstancias(): Promise<ConstanciaItem[]> {
  const { data } = await api.get<ApiData<ConstanciaItem[]>>('/constancias')
  return data.data
}

export function Constancias({ esEstudiante }: { esEstudiante: boolean }) {
  const [lista, setLista] = useState<ConstanciaItem[]>([])
  const [seleccion, setSeleccion] = useState<string[]>(['estudios'])
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [ultimoQr, setUltimoQr] = useState<string | null>(null)
  const [cargandoLista, setCargandoLista] = useState(true)
  const [errorLista, setErrorLista] = useState('')

  // Carga inicial: el setState solo ocurre en callbacks asíncronos para no
  // disparar renders en cascada dentro del cuerpo del efecto.
  useEffect(() => {
    let activo = true
    obtenerConstancias()
      .then((items) => activo && setLista(items))
      .catch(
        (err) =>
          activo && setErrorLista(mensajeDeError(err, 'No se pudieron cargar las constancias.'))
      )
      .finally(() => activo && setCargandoLista(false))
    return () => {
      activo = false
    }
  }, [])

  // Recarga manual (botón "Reintentar" y tras generar una constancia).
  async function recargar() {
    setCargandoLista(true)
    setErrorLista('')
    try {
      setLista(await obtenerConstancias())
    } catch (err) {
      setErrorLista(mensajeDeError(err, 'No se pudieron cargar las constancias.'))
    } finally {
      setCargandoLista(false)
    }
  }

  function toggle(id: string) {
    setSeleccion((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  async function generar() {
    setError('')
    setCargando(true)
    try {
      const endpoint = esEstudiante ? '/constancias/estudios' : '/constancias/trabajo'
      const { data } = await api.post<ConstanciaGenerarResponse>(endpoint, {
        data: seleccion.join(','),
      })
      descargarPdfBase64(data.pdf_base64, `constancia-${data.codigo_publico}.pdf`)
      const base = import.meta.env.VITE_API_URL ?? ''
      setUltimoQr(`${base}/verificar/${encodeURIComponent(data.codigo_publico)}/qr`)
      await recargar()
    } catch (err) {
      setError(mensajeDeError(err, 'No se pudo generar la constancia.'))
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <FileText className="size-5" /> Generar{' '}
            {esEstudiante ? 'constancia de estudios' : 'constancia de trabajo'}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {esEstudiante && (
            <div className="grid gap-2 sm:grid-cols-2">
              {TIPOS_ESTUDIO.map((t) => (
                <label
                  key={t.id}
                  htmlFor={`tipo-${t.id}`}
                  className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"
                >
                  <input
                    id={`tipo-${t.id}`}
                    type="checkbox"
                    checked={seleccion.includes(t.id)}
                    onChange={() => toggle(t.id)}
                  />
                  {t.label}
                </label>
              ))}
            </div>
          )}
          <Button
            onClick={generar}
            disabled={cargando || (esEstudiante && seleccion.length === 0)}
            aria-busy={cargando}
          >
            <Download className="size-4" aria-hidden="true" />{' '}
            {cargando ? 'Generando…' : 'Descargar PDF'}
          </Button>

          {ultimoQr && (
            <div className="flex items-center gap-3 rounded-lg border bg-muted/30 p-3">
              <img src={ultimoQr} alt="QR de verificación" className="size-24" />
              <div className="text-sm text-muted-foreground">
                <p className="flex items-center gap-1 font-medium text-foreground">
                  <QrCode className="size-4" /> Código QR de verificación
                </p>
                <p>Incluido en la constancia para validarla públicamente.</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Mis constancias emitidas</CardTitle>
        </CardHeader>
        <CardContent>
          {cargandoLista ? (
            <p className="text-sm text-muted-foreground">Cargando constancias…</p>
          ) : errorLista ? (
            <div className="space-y-3">
              <Alert variant="destructive">
                <AlertDescription>{errorLista}</AlertDescription>
              </Alert>
              <Button variant="outline" size="sm" onClick={recargar}>
                Reintentar
              </Button>
            </div>
          ) : lista.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aún no ha generado constancias.</p>
          ) : (
            <ul className="divide-y">
              {lista.map((c) => {
                const href = hrefSeguro(c.url_verificacion)
                return (
                  <li
                    key={c.codigo_publico}
                    className="flex items-center justify-between gap-3 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-medium capitalize">{c.tipo}</p>
                      <p className="text-xs text-muted-foreground">{c.fecha_emision}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {c.anulada && <Badge variant="destructive">Anulada</Badge>}
                      {href ? (
                        <a
                          href={href}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary hover:underline"
                        >
                          Verificar
                        </a>
                      ) : (
                        <span className="text-muted-foreground">Sin enlace</span>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
