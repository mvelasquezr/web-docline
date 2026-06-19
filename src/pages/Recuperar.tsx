import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Btn, Field } from '@/components/docline-ui'
import { Icon } from '@/components/Icon'
import { PwInput } from '@/components/PwInput'
import { api } from '@/lib/api'
import { mensajeDeError } from '@/lib/parseError'
import type { RecuperacionIniciarResponse, RecuperacionVerificarResponse } from '@/lib/types'

type Paso = 'email' | 'reto' | 'clave' | 'listo'

const STRENGTH_TXT = ['Muy débil', 'Débil', 'Media', 'Fuerte']

function scorePw(pw: string): number {
  let s = 0
  if (pw.length >= 8) s++
  if (/\d/.test(pw) && /[a-zA-Z]/.test(pw)) s++
  if (pw.length >= 10 && /[A-Z]/.test(pw) && /[^a-zA-Z0-9]/.test(pw)) s++
  return s
}

export function Recuperar() {
  const navigate = useNavigate()
  const [paso, setPaso] = useState<Paso>('email')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  // Paso email
  const [email, setEmail] = useState('')
  // Paso reto
  const [retoToken, setRetoToken] = useState('')
  const [posiciones, setPosiciones] = useState<number[]>([])
  const [banco, setBanco] = useState<string[]>([])
  const [slots, setSlots] = useState<(string | null)[]>([]) // alineado a `posiciones`
  // Paso clave
  const [resetToken, setResetToken] = useState('')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')

  const emailOk = /.+@.+\..+/.test(email)
  const usados = slots.filter((s): s is string => s !== null)
  const retoListo = slots.length > 0 && slots.every((s) => s !== null)
  const strength = scorePw(pw)
  const pwOk = pw.length >= 8 && pw === pw2

  async function enviarEmail(e: FormEvent) {
    e.preventDefault()
    if (!emailOk) return
    setError('')
    setCargando(true)
    try {
      const { data } = await api.post<RecuperacionIniciarResponse>('/recuperacion/iniciar', {
        email,
      })
      setRetoToken(data.reto_token)
      setPosiciones(data.posiciones)
      setBanco(data.banco)
      setSlots(data.posiciones.map(() => null))
      setPaso('reto')
    } catch (err) {
      setError(mensajeDeError(err, 'No se pudo iniciar la recuperación.'))
    } finally {
      setCargando(false)
    }
  }

  function colocar(palabra: string) {
    setSlots((prev) => {
      if (prev.includes(palabra)) return prev
      const i = prev.findIndex((s) => s === null)
      if (i === -1) return prev
      const n = [...prev]
      n[i] = palabra
      return n
    })
  }
  function limpiarSlot(i: number) {
    setSlots((prev) => prev.map((s, j) => (j === i ? null : s)))
  }

  async function verificarReto(e: FormEvent) {
    e.preventDefault()
    if (!retoListo) return
    setError('')
    setCargando(true)
    try {
      const respuestas: Record<string, string> = {}
      posiciones.forEach((p, i) => {
        respuestas[String(p)] = slots[i] ?? ''
      })
      const { data } = await api.post<RecuperacionVerificarResponse>('/recuperacion/verificar', {
        reto_token: retoToken,
        respuestas,
      })
      setResetToken(data.reset_token)
      setPaso('clave')
    } catch (err) {
      setError(mensajeDeError(err, 'Las palabras no son correctas. Inténtalo de nuevo.'))
    } finally {
      setCargando(false)
    }
  }

  async function cambiarClave(e: FormEvent) {
    e.preventDefault()
    if (!pwOk) return
    setError('')
    setCargando(true)
    try {
      await api.post('/recuperacion/reset', { reset_token: resetToken, password: pw })
      setPaso('listo')
    } catch (err) {
      setError(mensajeDeError(err, 'No se pudo actualizar la clave.'))
    } finally {
      setCargando(false)
    }
  }

  const banner = error && (
    <div className="info-banner" style={{ color: 'var(--destructive)' }}>
      <Icon name="info" size={18} />
      {error}
    </div>
  )

  if (paso === 'listo') {
    return (
      <>
        <div className="recover-ok">
          <div className="ic">
            <Icon name="check" size={28} />
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Contraseña actualizada</h2>
          <p style={{ color: 'var(--muted-foreground)', marginTop: '0.5rem' }}>
            Tu clave se cambió correctamente. Ya puedes iniciar sesión con tus nuevas credenciales.
          </p>
        </div>
        <Btn
          variant="primary"
          size="lg"
          icon="logout"
          style={{ width: '100%', marginTop: '1.2rem' }}
          onClick={() => navigate('/')}
        >
          Ir a iniciar sesión
        </Btn>
      </>
    )
  }

  if (paso === 'clave') {
    return (
      <>
        <div className="auth-head">
          <span className="eyebrow">
            <Icon name="lock" size={15} /> Paso 3 de 3
          </span>
          <h2>Crea una nueva contraseña</h2>
          <p>Tu identidad fue verificada. Define tu nueva clave de acceso.</p>
        </div>
        <form className="auth-form" onSubmit={cambiarClave}>
          {banner}
          <Field label="Nueva contraseña" hint="Mínimo 8 caracteres.">
            <PwInput
              value={pw}
              onChange={(v) => setPw(v.slice(0, 64))}
              autoComplete="new-password"
            />
            {pw.length > 0 && (
              <>
                <div className={'strength s' + strength}>
                  <i />
                  <i />
                  <i />
                </div>
                <div className="strength-label">
                  Seguridad: {STRENGTH_TXT[strength] ?? 'Muy débil'}
                </div>
              </>
            )}
          </Field>
          <Field label="Confirmar contraseña">
            <PwInput
              value={pw2}
              onChange={(v) => setPw2(v.slice(0, 64))}
              autoComplete="new-password"
            />
            {pw2.length > 0 && pw !== pw2 && (
              <span className="hint" style={{ color: 'var(--destructive)' }}>
                Las contraseñas no coinciden.
              </span>
            )}
          </Field>
          <Btn
            variant="primary"
            size="lg"
            type="submit"
            icon="check"
            style={{ width: '100%' }}
            disabled={!pwOk || cargando}
          >
            {cargando ? 'Guardando…' : 'Cambiar contraseña'}
          </Btn>
        </form>
        <div className="auth-foot">
          <Link to="/">← Volver a iniciar sesión</Link>
        </div>
      </>
    )
  }

  if (paso === 'reto') {
    return (
      <>
        <div className="auth-head">
          <span className="eyebrow">
            <Icon name="shield" size={15} /> Paso 2 de 3
          </span>
          <h2>Verifica tu frase de recuperación</h2>
          <p>Coloca, en orden, las palabras de tu frase que corresponden a cada posición.</p>
        </div>
        <form className="auth-form" onSubmit={verificarReto}>
          {banner}
          <div className="seed-grid">
            {posiciones.map((p, i) => {
              const val = slots[i]
              return (
                <div
                  className={'seed-cell hidden ' + (val ? 'filled' : 'empty')}
                  key={p}
                  onClick={() => val && limpiarSlot(i)}
                  title={val ? 'Quitar' : ''}
                >
                  <span className="seed-num">{p}</span>
                  {val ? (
                    <span className="seed-word">{val}</span>
                  ) : (
                    <span className="seed-slot-empty">— — —</span>
                  )}
                </div>
              )
            })}
          </div>
          <div>
            <div className="seed-label">Toca las palabras para completar las posiciones:</div>
            <div className="word-bank">
              {banco.map((w) => (
                <button
                  type="button"
                  key={w}
                  className={'word-chip' + (usados.includes(w) ? ' used' : '')}
                  onClick={() => colocar(w)}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>
          <Btn
            variant="primary"
            size="lg"
            type="submit"
            icon="check"
            style={{ width: '100%' }}
            disabled={!retoListo || cargando}
          >
            {cargando ? 'Verificando…' : 'Continuar'}
          </Btn>
        </form>
        <div className="auth-foot">
          <a onClick={() => setPaso('email')}>← Volver al paso anterior</a>
        </div>
      </>
    )
  }

  // paso === 'email'
  return (
    <>
      <div className="auth-head">
        <span className="eyebrow">
          <Icon name="lock" size={15} /> Paso 1 de 3
        </span>
        <h2>Recuperar contraseña</h2>
        <p>Introduce el correo registrado en tu cuenta para iniciar la recuperación.</p>
      </div>
      <form className="auth-form" onSubmit={enviarEmail}>
        {banner}
        <Field label="Correo electrónico">
          <div className="input-icon">
            <Icon name="mail" size={16} />
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="correo@uptos.edu.ve"
              autoComplete="username"
            />
          </div>
        </Field>
        <Btn
          variant="primary"
          size="lg"
          type="submit"
          icon="search"
          style={{ width: '100%' }}
          disabled={!emailOk || cargando}
        >
          {cargando ? 'Enviando…' : 'Continuar'}
        </Btn>
      </form>
      <div className="auth-foot">
        <Link to="/">← Volver a iniciar sesión</Link>
      </div>
    </>
  )
}
