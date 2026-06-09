import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileText, IdCard, LogOut, UserRound } from 'lucide-react'
import { Header } from '@/components/Header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/auth'
import { Constancias } from './panel/Constancias'
import { Carnet } from './panel/Carnet'

type Seccion = 'perfil' | 'constancias' | 'carnet'

export function Panel() {
  const { cuenta, logout } = useAuth()
  const navigate = useNavigate()
  const [seccion, setSeccion] = useState<Seccion>('perfil')
  const persona = cuenta?.persona

  const esEstudiante = persona?.es_estudiante ?? false

  const items: { id: Seccion; label: string; icon: typeof UserRound }[] = [
    { id: 'perfil', label: 'Mi perfil', icon: UserRound },
    { id: 'constancias', label: 'Constancias', icon: FileText },
    { id: 'carnet', label: 'Carnet', icon: IdCard },
  ]

  async function salir() {
    await logout()
    void navigate('/')
  }

  return (
    <div className="min-h-screen bg-muted/20">
      <Header>
        <Button variant="ghost" size="sm" onClick={salir} className="gap-2">
          <LogOut className="size-4" /> Salir
        </Button>
      </Header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 md:grid-cols-[260px_1fr]">
        <aside className="space-y-4">
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <UserRound className="size-6" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-medium">
                  {persona?.nombres} {persona?.apellidos}
                </p>
                <p className="truncate text-xs text-muted-foreground">{cuenta?.email}</p>
              </div>
            </CardContent>
          </Card>

          <nav className="space-y-1">
            {items.map((it) => (
              <button
                key={it.id}
                onClick={() => setSeccion(it.id)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                  seccion === it.id ? 'bg-primary text-primary-foreground' : 'hover:bg-accent'
                )}
              >
                <it.icon className="size-4" />
                {it.label}
              </button>
            ))}
          </nav>
        </aside>

        <section>
          {seccion === 'perfil' && persona && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Datos personales</CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="divide-y rounded-lg border text-sm">
                  <Fila t="Nombres" v={persona.nombres} />
                  <Fila t="Apellidos" v={persona.apellidos} />
                  <Fila t="Cédula" v={persona.cedula} />
                  <Fila t="Correo" v={cuenta.email} />
                  <div className="flex items-center justify-between gap-4 px-4 py-2.5">
                    <dt className="text-muted-foreground">Condición</dt>
                    <dd>
                      <Badge variant="secondary">
                        {esEstudiante ? 'Estudiante' : persona.es_docente ? 'Docente' : 'Empleado'}
                      </Badge>
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
          )}

          {seccion === 'constancias' && <Constancias esEstudiante={esEstudiante} />}
          {seccion === 'carnet' && <Carnet />}
        </section>
      </main>
    </div>
  )
}

function Fila({ t, v }: { t: string; v: string }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-2.5">
      <dt className="text-muted-foreground">{t}</dt>
      <dd className="font-medium">{v}</dd>
    </div>
  )
}
