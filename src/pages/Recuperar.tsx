import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CheckCircle2, KeyRound } from 'lucide-react'
import { AuthShell } from '@/components/AuthShell'
import { SeleccionPalabras } from '@/components/SeleccionPalabras'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { api } from '@/lib/api'
import { mensajeDeError } from '@/lib/parseError'
import type { RecuperacionIniciarResponse, RecuperacionVerificarResponse } from '@/lib/types'

type Paso = 'email' | 'reto' | 'clave' | 'listo'

export function Recuperar() {
  const navigate = useNavigate()
  const [paso, setPaso] = useState<Paso>('email')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  const [email, setEmail] = useState('')
  const [retoToken, setRetoToken] = useState('')
  const [palabras, setPalabras] = useState<string[]>([])
  const [elegidas, setElegidas] = useState<string[]>([])
  const [resetToken, setResetToken] = useState('')
  const [password, setPassword] = useState('')

  function fallo(err: unknown, fallback: string) {
    setError(mensajeDeError(err, fallback))
  }

  async function iniciar(e: FormEvent) {
    e.preventDefault()
    setError('')
    setCargando(true)
    try {
      const { data } = await api.post<RecuperacionIniciarResponse>('/recuperacion/iniciar', { email })
      setRetoToken(data.reto_token)
      setPalabras(data.palabras)
      setElegidas([])
      setPaso('reto')
    } catch (err) {
      fallo(err, 'No fue posible iniciar la recuperación.')
    } finally {
      setCargando(false)
    }
  }

  function toggle(palabra: string) {
    setElegidas((prev) => (prev.includes(palabra) ? prev.filter((p) => p !== palabra) : [...prev, palabra]))
  }

  async function verificar() {
    setError('')
    setCargando(true)
    try {
      const { data } = await api.post<RecuperacionVerificarResponse>('/recuperacion/verificar', { reto_token: retoToken, seleccion: elegidas })
      setResetToken(data.reset_token)
      setPaso('clave')
    } catch (err) {
      fallo(err, 'Las palabras seleccionadas no son correctas.')
      setElegidas([])
    } finally {
      setCargando(false)
    }
  }

  async function resetear(e: FormEvent) {
    e.preventDefault()
    setError('')
    setCargando(true)
    try {
      await api.post('/recuperacion/reset', { reset_token: resetToken, password })
      setPaso('listo')
    } catch (err) {
      fallo(err, 'No se pudo actualizar la clave.')
    } finally {
      setCargando(false)
    }
  }

  return (
    <AuthShell>
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Recuperar clave</CardTitle>
          <CardDescription>
            {paso === 'email' && 'Ingrese su correo institucional.'}
            {paso === 'reto' && 'Seleccione las 3 palabras de su frase semilla.'}
            {paso === 'clave' && 'Defina su nueva clave.'}
            {paso === 'listo' && '¡Clave actualizada!'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {paso === 'email' && (
            <form onSubmit={iniciar} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Correo</Label>
                <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="usuario@uptos.edu.ve" />
              </div>
              <Button type="submit" className="w-full" disabled={cargando} aria-busy={cargando}>
                {cargando ? 'Buscando…' : 'Continuar'}
              </Button>
            </form>
          )}

          {paso === 'reto' && (
            <div className="space-y-4">
              <Alert>
                <KeyRound className="size-4" />
                <AlertDescription>
                  Entre estas 12 palabras hay <strong>3 de su frase semilla</strong>. Selecciónelas.
                  ({elegidas.length}/3)
                </AlertDescription>
              </Alert>
              <SeleccionPalabras palabras={palabras} seleccionadas={elegidas} onToggle={toggle} max={3} />
              <Button className="w-full" disabled={elegidas.length !== 3 || cargando} onClick={verificar} aria-busy={cargando}>
                {cargando ? 'Verificando…' : 'Verificar'}
              </Button>
            </div>
          )}

          {paso === 'clave' && (
            <form onSubmit={resetear} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password">Nueva clave (mínimo 8)</Label>
                <Input id="password" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <Button type="submit" className="w-full" disabled={cargando} aria-busy={cargando}>
                {cargando ? 'Guardando…' : 'Actualizar clave'}
              </Button>
            </form>
          )}

          {paso === 'listo' && (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="mx-auto size-12 text-green-600" />
              <p className="text-sm text-muted-foreground">Su clave fue actualizada correctamente.</p>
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
