import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CheckCircle2, KeyRound } from 'lucide-react'
import { AuthShell } from '@/components/AuthShell'
import { SeleccionPalabras } from '@/components/SeleccionPalabras'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { api } from '@/lib/api'
import { useApi } from '@/lib/useApi'
import type { RecuperacionIniciarResponse, RecuperacionVerificarResponse } from '@/lib/types'

type Paso = 'email' | 'reto' | 'clave' | 'listo'

const esquemaEmail = z.object({
  email: z.string().min(1, 'Ingrese su correo.').email('Ingrese un correo válido.'),
})
type DatosEmail = z.infer<typeof esquemaEmail>

const esquemaClave = z.object({
  password: z.string().min(8, 'La clave debe tener al menos 8 caracteres.'),
})
type DatosClave = z.infer<typeof esquemaClave>

export function Recuperar() {
  const navigate = useNavigate()
  const { cargando, error, ejecutar } = useApi()
  const [paso, setPaso] = useState<Paso>('email')

  const [retoToken, setRetoToken] = useState('')
  const [palabras, setPalabras] = useState<string[]>([])
  const [elegidas, setElegidas] = useState<string[]>([])
  const [resetToken, setResetToken] = useState('')

  const emailForm = useForm<DatosEmail>({ resolver: zodResolver(esquemaEmail) })
  const claveForm = useForm<DatosClave>({ resolver: zodResolver(esquemaClave) })

  async function onEmail({ email }: DatosEmail) {
    const data = await ejecutar(
      () =>
        api
          .post<RecuperacionIniciarResponse>('/recuperacion/iniciar', { email })
          .then((r) => r.data),
      'No fue posible iniciar la recuperación.'
    )
    if (!data) return
    setRetoToken(data.reto_token)
    setPalabras(data.palabras)
    setElegidas([])
    setPaso('reto')
  }

  function toggle(palabra: string) {
    setElegidas((prev) =>
      prev.includes(palabra) ? prev.filter((p) => p !== palabra) : [...prev, palabra]
    )
  }

  async function verificar() {
    const data = await ejecutar(
      () =>
        api
          .post<RecuperacionVerificarResponse>('/recuperacion/verificar', {
            reto_token: retoToken,
            seleccion: elegidas,
          })
          .then((r) => r.data),
      'Las palabras seleccionadas no son correctas.'
    )
    if (!data) {
      setElegidas([])
      return
    }
    setResetToken(data.reset_token)
    setPaso('clave')
  }

  async function onClave({ password }: DatosClave) {
    const ok = await ejecutar(
      () => api.post('/recuperacion/reset', { reset_token: resetToken, password }).then(() => true),
      'No se pudo actualizar la clave.'
    )
    if (ok) setPaso('listo')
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
            <form onSubmit={emailForm.handleSubmit(onEmail)} className="space-y-4" noValidate>
              <div className="space-y-2">
                <Label htmlFor="email">Correo</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="usuario@uptos.edu.ve"
                  aria-invalid={!!emailForm.formState.errors.email}
                  aria-describedby={emailForm.formState.errors.email ? 'email-error' : undefined}
                  {...emailForm.register('email')}
                />
                {emailForm.formState.errors.email && (
                  <p id="email-error" className="text-sm text-destructive">
                    {emailForm.formState.errors.email.message}
                  </p>
                )}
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
              <SeleccionPalabras
                palabras={palabras}
                seleccionadas={elegidas}
                onToggle={toggle}
                max={3}
              />
              <Button
                className="w-full"
                disabled={elegidas.length !== 3 || cargando}
                onClick={verificar}
                aria-busy={cargando}
              >
                {cargando ? 'Verificando…' : 'Verificar'}
              </Button>
            </div>
          )}

          {paso === 'clave' && (
            <form onSubmit={claveForm.handleSubmit(onClave)} className="space-y-4" noValidate>
              <div className="space-y-2">
                <Label htmlFor="password">Nueva clave (mínimo 8)</Label>
                <Input
                  id="password"
                  type="password"
                  aria-invalid={!!claveForm.formState.errors.password}
                  aria-describedby={
                    claveForm.formState.errors.password ? 'password-error' : undefined
                  }
                  {...claveForm.register('password')}
                />
                {claveForm.formState.errors.password && (
                  <p id="password-error" className="text-sm text-destructive">
                    {claveForm.formState.errors.password.message}
                  </p>
                )}
              </div>
              <Button type="submit" className="w-full" disabled={cargando} aria-busy={cargando}>
                {cargando ? 'Guardando…' : 'Actualizar clave'}
              </Button>
            </form>
          )}

          {paso === 'listo' && (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="mx-auto size-12 text-green-600" />
              <p className="text-sm text-muted-foreground">
                Su clave fue actualizada correctamente.
              </p>
              <Button className="w-full" onClick={() => void navigate('/')}>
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
