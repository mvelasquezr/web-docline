import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Btn, Field } from '@/components/docline-ui'
import { Icon } from '@/components/Icon'
import { PwInput } from '@/components/PwInput'
import { useAuth } from '@/lib/auth'
import { mensajeDeError } from '@/lib/parseError'

export function Login() {
  const { cuenta, login } = useAuth()
  const navigate = useNavigate()
  const [correo, setCorreo] = useState('')
  const [pw, setPw] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  if (cuenta) return <Navigate to="/panel" replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setCargando(true)
    try {
      await login(correo, pw)
      void navigate('/panel')
    } catch (err) {
      setError(mensajeDeError(err, 'Correo o contraseña incorrectos.'))
    } finally {
      setCargando(false)
    }
  }

  return (
    <>
      <div className="auth-head">
        <span className="eyebrow">
          <Icon name="lock" size={15} /> Acceso al sistema
        </span>
        <h2>Iniciar sesión</h2>
        <p>Ingresa con tu correo electrónico y tu contraseña.</p>
      </div>

      {error && (
        <div
          className="info-banner"
          style={{ marginBottom: '1.2rem', color: 'var(--destructive)' }}
        >
          <Icon name="info" size={18} />
          {error}
        </div>
      )}

      <form className="auth-form" onSubmit={submit}>
        <Field label="Correo electrónico">
          <div className="input-icon">
            <Icon name="mail" size={16} />
            <input
              className="input"
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="correo@uptos.edu.ve"
              autoComplete="username"
            />
          </div>
        </Field>

        <div className="field">
          <div className="label-row">
            <label style={{ fontSize: '0.8rem', fontWeight: 500 }}>Contraseña</label>
            <Link to="/recuperar">¿Olvidaste tu clave?</Link>
          </div>
          <PwInput value={pw} onChange={setPw} autoComplete="current-password" />
        </div>

        <Btn
          variant="primary"
          size="lg"
          type="submit"
          icon="logout"
          style={{ width: '100%' }}
          disabled={cargando}
        >
          {cargando ? 'Ingresando…' : 'Ingresar'}
        </Btn>

        <div className="auth-divider">o</div>

        <Btn
          variant="outline"
          size="lg"
          icon="shield"
          style={{ width: '100%' }}
          onClick={() => navigate('/validar')}
        >
          Validar un documento
        </Btn>
      </form>
    </>
  )
}
