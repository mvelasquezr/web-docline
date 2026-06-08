import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AxiosError } from 'axios'
import { CheckCircle2, ShieldCheck } from 'lucide-react'
import { AuthShell } from '@/components/AuthShell'
import { SeleccionPalabras } from '@/components/SeleccionPalabras'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { api } from '@/lib/api'

type Paso = 'datos' | 'semilla' | 'confirmar' | 'listo'

export function Registro() {
  const navigate = useNavigate()
  const [paso, setPaso] = useState<Paso>('datos')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  const [cedula, setCedula] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const [registroToken, setRegistroToken] = useState('')
  const [candidatas, setCandidatas] = useState<string[]>([])
  const [elegidas, setElegidas] = useState<string[]>([])
  const [confirmToken, setConfirmToken] = useState<string | null>(null)

  function fallo(err: unknown, fallback: string) {
    const ax = err as AxiosError<{ mensaje?: string }>
    setError(ax.response?.data?.mensaje ?? fallback)
  }

  async function iniciar(e: FormEvent) {
    e.preventDefault()
    setError('')
    setCargando(true)
    try {
      const { data } = await api.post('/registro/iniciar', { cedula, email, password })
      setRegistroToken(data.registro_token)
      setCandidatas(data.palabras_candidatas)
      setConfirmToken(data.confirmacion_token ?? null)
      setPaso('semilla')
    } catch (err) {
      fallo(err, 'No se pudo iniciar el registro.')
    } finally {
      setCargando(false)
    }
  }

  function toggle(palabra: string) {
    setElegidas((prev) =>
      prev.includes(palabra) ? prev.filter((p) => p !== palabra) : [...prev, palabra]
    )
  }

  async function guardarSemilla() {
    setError('')
    setCargando(true)
    try {
      await api.post('/registro/seed', { registro_token: registroToken, palabras: elegidas })
      setPaso('confirmar')
    } catch (err) {
      fallo(err, 'No se pudo guardar la frase semilla.')
    } finally {
      setCargando(false)
    }
  }

  async function confirmar() {
    if (!confirmToken) return
    setError('')
    setCargando(true)
    try {
      await api.post('/registro/confirmar', { token: confirmToken })
      setPaso('listo')
    } catch (err) {
      fallo(err, 'No se pudo confirmar la cuenta.')
    } finally {
      setCargando(false)
    }
  }

  return (
    <AuthShell>
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Registro</CardTitle>
          <CardDescription>
            {paso === 'datos' && 'Verifique su identidad y cree su acceso.'}
            {paso === 'semilla' && 'Elija y memorice 5 palabras (frase de recuperación).'}
            {paso === 'confirmar' && 'Confirme su cuenta para finalizar.'}
            {paso === 'listo' && '¡Registro completado!'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {paso === 'datos' && (
            <form onSubmit={iniciar} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="cedula">Cédula</Label>
                <Input id="cedula" inputMode="numeric" required value={cedula} onChange={(e) => setCedula(e.target.value)} placeholder="Solo números" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Correo institucional</Label>
                <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="usuario@uptos.edu.ve" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Clave (mínimo 8 caracteres)</Label>
                <Input id="password" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <Button type="submit" className="w-full" disabled={cargando}>
                {cargando ? 'Verificando…' : 'Continuar'}
              </Button>
            </form>
          )}

          {paso === 'semilla' && (
            <div className="space-y-4">
              <Alert>
                <ShieldCheck className="size-4" />
                <AlertDescription>
                  Seleccione <strong>5 palabras</strong>. Anótelas en orden seguro: las necesitará para
                  recuperar su clave. Seleccionadas: <strong>{elegidas.length}/5</strong>
                </AlertDescription>
              </Alert>
              <SeleccionPalabras palabras={candidatas} seleccionadas={elegidas} onToggle={toggle} max={5} />
              <Button className="w-full" disabled={elegidas.length !== 5 || cargando} onClick={guardarSemilla}>
                {cargando ? 'Guardando…' : 'Guardar frase semilla'}
              </Button>
            </div>
          )}

          {paso === 'confirmar' && (
            <div className="space-y-4">
              <Alert>
                <AlertDescription>
                  Se envió un enlace de confirmación a su correo. {confirmToken && '(En desarrollo puede confirmar directamente.)'}
                </AlertDescription>
              </Alert>
              {confirmToken && (
                <Button className="w-full" disabled={cargando} onClick={confirmar}>
                  {cargando ? 'Confirmando…' : 'Confirmar cuenta ahora'}
                </Button>
              )}
            </div>
          )}

          {paso === 'listo' && (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="mx-auto size-12 text-green-600" />
              <p className="text-sm text-muted-foreground">Su cuenta está activa. Ya puede iniciar sesión.</p>
              <Button className="w-full" onClick={() => navigate('/')}>
                Ir a iniciar sesión
              </Button>
            </div>
          )}

          <div className="mt-4 text-center text-sm">
            <Link to="/" className="text-primary hover:underline">
              Volver a iniciar sesión
            </Link>
          </div>
        </CardContent>
      </Card>
    </AuthShell>
  )
}
