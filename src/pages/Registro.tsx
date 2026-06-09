import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CheckCircle2, ShieldCheck } from 'lucide-react'
import { AuthShell } from '@/components/AuthShell'
import { SeleccionPalabras } from '@/components/SeleccionPalabras'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { api } from '@/lib/api'
import { mensajeDeError } from '@/lib/parseError'
import type { RegistroIniciarResponse } from '@/lib/types'

type Paso = 'datos' | 'semilla' | 'confirmar' | 'listo'

const esquemaDatos = z
  .object({
    cedula: z
      .string()
      .min(1, 'Ingrese su cédula.')
      .regex(/^\d+$/, 'La cédula debe contener solo números.'),
    email: z.string().min(1, 'Ingrese su correo.').email('Ingrese un correo válido.'),
    password: z.string().min(8, 'La clave debe tener al menos 8 caracteres.'),
    confirmar: z.string().min(1, 'Confirme su clave.'),
  })
  .refine((d) => d.password === d.confirmar, {
    message: 'Las claves no coinciden.',
    path: ['confirmar'],
  })
type DatosRegistro = z.infer<typeof esquemaDatos>

export function Registro() {
  const navigate = useNavigate()
  const [paso, setPaso] = useState<Paso>('datos')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  const [registroToken, setRegistroToken] = useState('')
  const [candidatas, setCandidatas] = useState<string[]>([])
  const [elegidas, setElegidas] = useState<string[]>([])
  const [confirmToken, setConfirmToken] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<DatosRegistro>({ resolver: zodResolver(esquemaDatos) })

  function fallo(err: unknown, fallback: string) {
    setError(mensajeDeError(err, fallback))
  }

  async function onDatos(datos: DatosRegistro) {
    setError('')
    try {
      const { data } = await api.post<RegistroIniciarResponse>('/registro/iniciar', {
        cedula: datos.cedula,
        email: datos.email,
        password: datos.password,
      })
      setRegistroToken(data.registro_token)
      setCandidatas(data.palabras_candidatas)
      setConfirmToken(data.confirmacion_token ?? null)
      setPaso('semilla')
    } catch (err) {
      fallo(err, 'No se pudo iniciar el registro.')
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
            <form onSubmit={handleSubmit(onDatos)} className="space-y-4" noValidate>
              <div className="space-y-2">
                <Label htmlFor="cedula">Cédula</Label>
                <Input
                  id="cedula"
                  inputMode="numeric"
                  placeholder="Solo números"
                  aria-invalid={!!errors.cedula}
                  aria-describedby={errors.cedula ? 'cedula-error' : undefined}
                  {...register('cedula')}
                />
                {errors.cedula && (
                  <p id="cedula-error" className="text-sm text-destructive">
                    {errors.cedula.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Correo institucional</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="usuario@uptos.edu.ve"
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                  {...register('email')}
                />
                {errors.email && (
                  <p id="email-error" className="text-sm text-destructive">
                    {errors.email.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Clave (mínimo 8 caracteres)</Label>
                <Input
                  id="password"
                  type="password"
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                  {...register('password')}
                />
                {errors.password && (
                  <p id="password-error" className="text-sm text-destructive">
                    {errors.password.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmar">Repita la clave</Label>
                <Input
                  id="confirmar"
                  type="password"
                  aria-invalid={!!errors.confirmar}
                  aria-describedby={errors.confirmar ? 'confirmar-error' : undefined}
                  {...register('confirmar')}
                />
                {errors.confirmar && (
                  <p id="confirmar-error" className="text-sm text-destructive">
                    {errors.confirmar.message}
                  </p>
                )}
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={isSubmitting}
                aria-busy={isSubmitting}
              >
                {isSubmitting ? 'Verificando…' : 'Continuar'}
              </Button>
            </form>
          )}

          {paso === 'semilla' && (
            <div className="space-y-4">
              <Alert>
                <ShieldCheck className="size-4" />
                <AlertDescription>
                  Seleccione <strong>5 palabras</strong>. Anótelas en orden seguro: las necesitará
                  para recuperar su clave. Seleccionadas: <strong>{elegidas.length}/5</strong>
                </AlertDescription>
              </Alert>
              <SeleccionPalabras
                palabras={candidatas}
                seleccionadas={elegidas}
                onToggle={toggle}
                max={5}
              />
              <Button
                className="w-full"
                disabled={elegidas.length !== 5 || cargando}
                onClick={guardarSemilla}
                aria-busy={cargando}
              >
                {cargando ? 'Guardando…' : 'Guardar frase semilla'}
              </Button>
            </div>
          )}

          {paso === 'confirmar' && (
            <div className="space-y-4">
              <Alert>
                <AlertDescription>
                  Se envió un enlace de confirmación a su correo.{' '}
                  {confirmToken && '(En desarrollo puede confirmar directamente.)'}
                </AlertDescription>
              </Alert>
              {confirmToken && (
                <Button
                  className="w-full"
                  disabled={cargando}
                  onClick={confirmar}
                  aria-busy={cargando}
                >
                  {cargando ? 'Confirmando…' : 'Confirmar cuenta ahora'}
                </Button>
              )}
            </div>
          )}

          {paso === 'listo' && (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="mx-auto size-12 text-green-600" />
              <p className="text-sm text-muted-foreground">
                Su cuenta está activa. Ya puede iniciar sesión.
              </p>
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
