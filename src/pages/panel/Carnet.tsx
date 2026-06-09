import { useState } from 'react'
import { IdCard } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { api } from '@/lib/api'
import { descargarPdfBase64 } from '@/lib/descargas'
import { mensajeDeError } from '@/lib/parseError'
import type { CarnetResponse } from '@/lib/types'

export function Carnet() {
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  async function generar() {
    setError('')
    setCargando(true)
    try {
      const { data } = await api.post<CarnetResponse>('/constancias/carnet')
      descargarPdfBase64(data.pdf_base64, 'carnet.pdf')
    } catch (err) {
      setError(mensajeDeError(err, 'No se pudo generar el carnet.'))
    } finally {
      setCargando(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <IdCard className="size-5" /> Carnet estudiantil
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <p className="text-sm text-muted-foreground">Genere y descargue su carnet institucional en PDF.</p>
        <Button onClick={generar} disabled={cargando}>
          {cargando ? 'Generando…' : 'Descargar carnet'}
        </Button>
      </CardContent>
    </Card>
  )
}
