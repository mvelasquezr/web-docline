import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Btn, Field, Badge } from '@/components/docline-ui'
import { Icon } from '@/components/Icon'
import { PwInput } from '@/components/PwInput'
import { api } from '@/lib/api'
import { mensajeDeError } from '@/lib/parseError'
import { buscarPersonaRegistro, fotoDataUrl } from '@/lib/registro'
import type { PersonaRegistro, RegistroIniciarResponse } from '@/lib/types'

type Paso = 'buscar' | 'datos' | 'frase' | 'verificar' | 'confirmar' | 'listo'

/** Posiciones (1-based) de la frase de 12 que el usuario reescribe para confirmar. */
const POS_CONFIRMAR = [3, 7, 11]

/** Refleja App\Rules\PasswordPolicy del backend: no editar una sin la otra. */
const REGLAS_PASSWORD: { label: string; test: (v: string) => boolean }[] = [
  { label: 'Mínimo 8 caracteres', test: (v) => v.length >= 8 },
  { label: 'Una letra mayúscula', test: (v) => /[A-Z]/.test(v) },
  { label: 'Una letra minúscula', test: (v) => /[a-z]/.test(v) },
  { label: 'Un número', test: (v) => /[0-9]/.test(v) },
  { label: 'Un carácter especial', test: (v) => /[^A-Za-z0-9]/.test(v) },
]

export function Registro() {
  const navigate = useNavigate()
  const [paso, setPaso] = useState<Paso>('buscar')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  // buscar / confirmar persona
  const [ci, setCi] = useState('')
  const [persona, setPersona] = useState<PersonaRegistro | null>(null)
  // datos de acceso
  const [correo, setCorreo] = useState('')
  const [correoC, setCorreoC] = useState('')
  const [pw, setPw] = useState('')
  const [pwC, setPwC] = useState('')
  // frase semilla
  const [registroToken, setRegistroToken] = useState('')
  const [frase, setFrase] = useState<string[]>([])
  const [confirmToken, setConfirmToken] = useState<string | null>(null)
  const [reescritura, setReescritura] = useState<Record<number, string>>({})
  const [fraseCopiada, setFraseCopiada] = useState(false)

  const correoOk = /.+@.+\..+/.test(correo) && correo === correoC
  const pwCumpleReglas = REGLAS_PASSWORD.every((r) => r.test(pw))
  const pwOk = pwCumpleReglas && pw === pwC
  const datosOk = correoOk && pwOk
  const reescrituraOk = POS_CONFIRMAR.every((p) => (reescritura[p] ?? '').trim().length > 0)

  const banner = error && (
    <div className="info-banner" style={{ color: 'var(--destructive)' }}>
      <Icon name="info" size={18} />
      {error}
    </div>
  )

  async function buscar(e: FormEvent) {
    e.preventDefault()
    if (ci.length < 6) return
    setError('')
    setCargando(true)
    try {
      const p = await buscarPersonaRegistro(ci)
      setPersona(p)
      if (!p.ya_registrado) setPaso('datos')
    } catch (err) {
      setError(mensajeDeError(err, 'No se encontró la persona en el directorio institucional.'))
    } finally {
      setCargando(false)
    }
  }

  function reset() {
    setPersona(null)
    setCorreo('')
    setCorreoC('')
    setPw('')
    setPwC('')
    setError('')
    setPaso('buscar')
  }

  async function registrar(e: FormEvent) {
    e.preventDefault()
    if (!datosOk) return
    setError('')
    setCargando(true)
    try {
      const { data } = await api.post<RegistroIniciarResponse>('/registro/iniciar', {
        cedula: ci,
        email: correo,
        password: pw,
      })
      setRegistroToken(data.registro_token)
      setFrase(data.frase)
      setConfirmToken(data.confirmacion_token ?? null)
      setPaso('frase')
    } catch (err) {
      setError(mensajeDeError(err, 'No se pudo crear el registro.'))
    } finally {
      setCargando(false)
    }
  }

  async function confirmarFrase(e: FormEvent) {
    e.preventDefault()
    if (!reescrituraOk) return
    setError('')
    setCargando(true)
    try {
      const confirmacion: Record<string, string> = {}
      POS_CONFIRMAR.forEach((p) => {
        confirmacion[String(p)] = reescritura[p].trim()
      })
      await api.post('/registro/seed', { registro_token: registroToken, confirmacion })
      // En desarrollo el token de confirmación viene en la respuesta → activa de una vez.
      if (confirmToken) {
        await api.post('/registro/confirmar', { token: confirmToken })
        setPaso('listo')
      } else {
        setPaso('confirmar')
      }
    } catch (err) {
      setError(mensajeDeError(err, 'Las palabras no coinciden con tu frase. Verifícalas.'))
    } finally {
      setCargando(false)
    }
  }

  async function copiarFrase() {
    try {
      await navigator.clipboard.writeText(frase.join(' '))
      setFraseCopiada(true)
      setTimeout(() => setFraseCopiada(false), 2000)
    } catch {
      // Sin permiso de portapapeles: el usuario siempre puede copiarlas a mano.
    }
  }

  // ---- Pantallas ----

  if (paso === 'listo') {
    return (
      <>
        <div className="recover-ok">
          <div className="ic">
            <Icon name="check" size={28} />
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Cuenta creada</h2>
          <p style={{ color: 'var(--muted-foreground)', marginTop: '0.5rem' }}>
            Tu cuenta quedó activa. Ya puedes iniciar sesión con tu correo y tu clave.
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

  if (paso === 'confirmar') {
    return (
      <>
        <div className="auth-head">
          <span className="eyebrow">
            <Icon name="mail" size={15} /> Último paso
          </span>
          <h2>Revisa tu correo</h2>
          <p>Te enviamos un enlace de confirmación. Ábrelo para activar tu cuenta.</p>
        </div>
        <div className="auth-foot" style={{ marginTop: '0.5rem' }}>
          <Link to="/">← Volver a iniciar sesión</Link>
        </div>
      </>
    )
  }

  if (paso === 'verificar') {
    return (
      <>
        <div className="auth-head">
          <span className="eyebrow">
            <Icon name="shield" size={15} /> Confirma tu frase
          </span>
          <h2>Reescribe 3 palabras</h2>
          <p>Para confirmar que la guardaste, escribe las palabras de las posiciones indicadas.</p>
        </div>
        <form className="auth-form" onSubmit={confirmarFrase}>
          {banner}
          <div className="seed-grid">
            {POS_CONFIRMAR.map((p) => (
              <div className="seed-cell" key={p}>
                <span className="seed-num">{p}</span>
                <input
                  className="seed-input"
                  value={reescritura[p] ?? ''}
                  onChange={(e) => setReescritura((r) => ({ ...r, [p]: e.target.value }))}
                  placeholder="palabra"
                  autoComplete="off"
                  spellCheck={false}
                />
              </div>
            ))}
          </div>
          <Btn
            variant="primary"
            size="lg"
            type="submit"
            icon="check"
            style={{ width: '100%' }}
            disabled={!reescrituraOk || cargando}
          >
            {cargando ? 'Verificando…' : 'Confirmar y crear cuenta'}
          </Btn>
        </form>
        <div className="auth-foot">
          <a onClick={() => setPaso('frase')}>← Ver la frase otra vez</a>
        </div>
      </>
    )
  }

  if (paso === 'frase') {
    return (
      <>
        <div className="auth-head">
          <span className="eyebrow">
            <Icon name="lock" size={15} /> Frase de recuperación
          </span>
          <h2>Anota estas 12 palabras</h2>
          <p>
            Son tu frase de recuperación. Guárdalas EN ORDEN y en un lugar seguro; no se volverán a
            mostrar.
          </p>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.6rem' }}>
          <Btn
            variant="outline"
            size="sm"
            icon={fraseCopiada ? 'check' : 'clipboard'}
            onClick={copiarFrase}
          >
            {fraseCopiada ? 'Copiada' : 'Copiar frase'}
          </Btn>
        </div>
        <div className="seed-grid">
          {frase.map((w, i) => (
            <div className="seed-cell" key={i}>
              <span className="seed-num">{i + 1}</span>
              <span className="seed-word">{w}</span>
            </div>
          ))}
        </div>
        <Btn
          variant="primary"
          size="lg"
          icon="check"
          style={{ width: '100%', marginTop: '1.05rem' }}
          onClick={() => {
            setReescritura({})
            setPaso('verificar')
          }}
        >
          Ya las anoté, continuar
        </Btn>
      </>
    )
  }

  if (paso === 'datos' && persona) {
    const foto = fotoDataUrl(persona.foto)
    return (
      <>
        <div className="auth-head">
          <span className="eyebrow">
            <Icon name="user" size={15} /> Confirma tu identidad
          </span>
          <h2>Crear acceso</h2>
          <p>Verifica que eres tú y define tus datos de acceso.</p>
        </div>
        <form className="auth-form" onSubmit={registrar}>
          {banner}
          <div className="reg-person">
            {foto ? (
              <img src={foto} alt="" />
            ) : (
              <div className="rp-ph">
                <Icon name="user" size={26} />
              </div>
            )}
            <div className="rp-info">
              <b>
                {persona.nombres} {persona.apellidos}
              </b>
              <span className="rp-ci">C.I. {persona.cedula}</span>
              <div className="rp-tags">
                {persona.type_str.map((t, i) => (
                  <Badge key={t} variant={i === 0 ? 'primary' : 'outline'}>
                    {t}
                  </Badge>
                ))}
              </div>
            </div>
            <button type="button" className="rp-change" onClick={reset}>
              Cambiar
            </button>
          </div>

          <div className="auth-divider">datos de acceso</div>

          <Field label="Correo electrónico">
            <div className="input-icon">
              <Icon name="mail" size={16} />
              <input
                className="input"
                type="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="correo@unem.edu.ve"
                autoComplete="email"
              />
            </div>
          </Field>
          <Field label="Confirmar correo">
            <div className="input-icon">
              <Icon name="mail" size={16} />
              <input
                className="input"
                type="email"
                value={correoC}
                onChange={(e) => setCorreoC(e.target.value)}
                placeholder="correo@unem.edu.ve"
                autoComplete="email"
              />
            </div>
            {correoC.length > 0 && correo !== correoC && (
              <span className="hint" style={{ color: 'var(--destructive)' }}>
                Los correos no coinciden.
              </span>
            )}
          </Field>
          <Field label="Contraseña">
            <PwInput value={pw} onChange={setPw} autoComplete="new-password" />
            <ul
              style={{
                listStyle: 'none',
                display: 'grid',
                gap: '0.2rem',
                margin: '0.4rem 0 0',
                padding: 0,
                fontSize: '0.8rem',
              }}
            >
              {REGLAS_PASSWORD.map((r) => {
                const ok = r.test(pw)
                return (
                  <li
                    key={r.label}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      color: ok ? 'var(--primary)' : 'var(--muted-foreground)',
                    }}
                  >
                    <Icon name={ok ? 'check' : 'x'} size={13} />
                    {r.label}
                  </li>
                )
              })}
            </ul>
          </Field>
          <Field label="Confirmar contraseña">
            <PwInput value={pwC} onChange={setPwC} autoComplete="new-password" />
            {pwC.length > 0 && pw !== pwC && (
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
            disabled={!datosOk || cargando}
          >
            {cargando ? 'Creando…' : 'Continuar'}
          </Btn>
        </form>
      </>
    )
  }

  // paso === 'buscar'
  return (
    <>
      <div className="auth-head">
        <span className="eyebrow">
          <Icon name="user" size={15} /> Crear cuenta
        </span>
        <h2>Regístrate</h2>
        <p>Ingresa tu cédula para encontrar tus datos en el sistema.</p>
      </div>
      <form className="auth-form" onSubmit={buscar}>
        {banner}
        <Field label="Cédula de identidad">
          <div className="search-group">
            <div className="input-icon" style={{ flex: 1 }}>
              <Icon name="user" size={16} />
              <input
                className="input"
                value={ci}
                autoFocus
                onChange={(e) => {
                  setCi(e.target.value.replace(/[^0-9]/g, ''))
                  setPersona(null)
                }}
                placeholder="16818597"
                maxLength={9}
                inputMode="numeric"
              />
            </div>
            <Btn variant="primary" type="submit" icon="search" disabled={ci.length < 6 || cargando}>
              {cargando ? '…' : 'Buscar'}
            </Btn>
          </div>
        </Field>
      </form>

      {persona?.ya_registrado && (
        <div className="info-banner" style={{ marginTop: '1.2rem' }}>
          <Icon name="info" size={18} />
          <span>
            Esta persona ya tiene una cuenta. <Link to="/">Inicia sesión</Link>.
          </span>
        </div>
      )}

      <p className="hint-link" style={{ textAlign: 'left', lineHeight: 1.5, marginTop: '0.4rem' }}>
        Mostraremos tus datos registrados para que confirmes tu identidad antes de crear el acceso.
      </p>
    </>
  )
}
