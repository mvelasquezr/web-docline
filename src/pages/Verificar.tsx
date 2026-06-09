import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { AxiosError } from 'axios'
import { BadgeCheck, ShieldX, WifiOff } from 'lucide-react'
import { AuthShell } from '@/components/AuthShell'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { api } from '@/lib/api'

interface ConstanciaInfo {
  tipo: string
  fecha_emision: string
  titular: string
  cedula: string
}

export function Verificar() {
  const { codigo } = useParams<{ codigo: string }>()
  const [estado, setEstado] = useState<'cargando' | 'valida' | 'invalida' | 'error'>('cargando')
  const [info, setInfo] = useState<ConstanciaInfo | null>(null)
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    let activo = true
    api
      .get(`/verificar/${codigo}`)
      .then(({ data }) => {
        if (!activo) return
        setInfo(data.constancia)
        setEstado('valida')
      })
      .catch((err) => {
        if (!activo) return
        // 4xx → la constancia no existe / fue anulada. Timeout, red o 5xx → error recuperable.
        const status = err instanceof AxiosError ? err.response?.status : undefined
        setEstado(status && status >= 400 && status < 500 ? 'invalida' : 'error')
      })
    return () => {
      activo = false
    }
  }, [codigo, intento])

  return (
    <AuthShell>
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Verificación de constancia</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {estado === 'cargando' && <p className="text-muted-foreground">Verificando…</p>}

          {estado === 'error' && (
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <WifiOff className="size-14 text-muted-foreground" />
              <p className="font-medium">No se pudo verificar</p>
              <p className="text-sm text-muted-foreground">
                Hubo un problema de conexión con el servidor. Intente nuevamente.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setEstado('cargando')
                  setIntento((n) => n + 1)
                }}
              >
                Reintentar
              </Button>
            </div>
          )}

          {estado === 'invalida' && (
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <ShieldX className="size-14 text-destructive" />
              <p className="font-medium text-destructive">Constancia no válida</p>
              <p className="text-sm text-muted-foreground">
                El documento no existe, fue anulado o el código es inválido.
              </p>
            </div>
          )}

          {estado === 'valida' && info && (
            <div className="space-y-4">
              <div className="flex flex-col items-center gap-2 py-2 text-center">
                <BadgeCheck className="size-14 text-green-600" />
                <Badge variant="success">Documento auténtico</Badge>
              </div>
              <dl className="divide-y rounded-lg border text-sm">
                <Fila termino="Tipo" valor={info.tipo} />
                <Fila termino="Titular" valor={info.titular} />
                <Fila termino="Cédula" valor={info.cedula} />
                <Fila termino="Fecha de emisión" valor={info.fecha_emision} />
              </dl>
            </div>
          )}
        </CardContent>
      </Card>
    </AuthShell>
  )
}

function Fila({ termino, valor }: { termino: string; valor: string }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-2.5">
      <dt className="text-muted-foreground">{termino}</dt>
      <dd className="font-medium capitalize">{valor}</dd>
    </div>
  )
}
