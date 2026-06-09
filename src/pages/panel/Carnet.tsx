import { IdCard } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { api } from '@/lib/api'
import { descargarPdfBase64 } from '@/lib/descargas'
import { useApi } from '@/lib/useApi'
import type { CarnetResponse } from '@/lib/types'

export function Carnet() {
  const { cargando, error, ejecutar } = useApi()

  async function generar() {
    const data = await ejecutar(
      () => api.post<CarnetResponse>('/constancias/carnet').then((r) => r.data),
      'No se pudo generar el carnet.'
    )
    if (data) descargarPdfBase64(data.pdf_base64, 'carnet.pdf')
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
        <p className="text-sm text-muted-foreground">
          Genere y descargue su carnet institucional en PDF.
        </p>
        <Button onClick={generar} disabled={cargando}>
          {cargando ? 'Generando…' : 'Descargar carnet'}
        </Button>
      </CardContent>
    </Card>
  )
}
