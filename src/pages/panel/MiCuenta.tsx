import { useState } from 'react'
import { Card, CardHead, Btn, Field, Input, Plain, TabsLine } from '@/components/docline-ui'
import { Icon } from '@/components/Icon'
import { cambiarClave, cambiarCorreo } from '@/lib/cuenta'
import { mensajeDeError } from '@/lib/parseError'
import { useAuth } from '@/lib/auth'

export function MiCuenta({ correoActual }: { correoActual?: string }) {
  const { refrescarCuenta } = useAuth()
  const [tab, setTab] = useState<'clave' | 'correo'>('clave')

  // Cambiar clave
  const [claveActual, setClaveActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [confirmaClave, setConfirmaClave] = useState('')
  // Cambiar correo
  const [clave, setClave] = useState('')
  const [correo, setCorreo] = useState('')
  const [confirmaCorreo, setConfirmaCorreo] = useState('')

  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')

  const claveOk =
    nueva.length >= 5 && nueva.length <= 15 && nueva === confirmaClave && claveActual.length > 0
  const correoOk = /.+@.+\..+/.test(correo) && correo === confirmaCorreo && clave.length > 0

  async function guardarClave() {
    setError('')
    setAviso('')
    setCargando(true)
    try {
      await cambiarClave(claveActual, nueva)
      setAviso('Clave actualizada.')
      setClaveActual('')
      setNueva('')
      setConfirmaClave('')
    } catch (e) {
      setError(mensajeDeError(e, 'No se pudo actualizar la clave.'))
    } finally {
      setCargando(false)
    }
  }

  async function guardarCorreo() {
    setError('')
    setAviso('')
    setCargando(true)
    try {
      await cambiarCorreo(clave, correo)
      setAviso('Correo actualizado.')
      setClave('')
      setCorreo('')
      setConfirmaCorreo('')
      await refrescarCuenta()
    } catch (e) {
      setError(mensajeDeError(e, 'No se pudo actualizar el correo.'))
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="fade-in">
      <div className="page-head">
        <h1>Mi cuenta</h1>
        <p>Administra tus credenciales de acceso al sistema.</p>
      </div>
      <div style={{ maxWidth: 560 }}>
        <TabsLine
          tabs={[
            { id: 'clave', label: 'Cambiar clave' },
            { id: 'correo', label: 'Cambiar correo' },
          ]}
          active={tab}
          onChange={(id) => {
            setTab(id as 'clave' | 'correo')
            setError('')
            setAviso('')
          }}
        />

        {error && (
          <div className="info-banner" style={{ margin: '1rem 0 0', color: 'var(--destructive)' }}>
            <Icon name="info" size={18} />
            {error}
          </div>
        )}
        {aviso && (
          <div className="info-banner" style={{ margin: '1rem 0 0' }}>
            <Icon name="check" size={18} />
            {aviso}
          </div>
        )}

        <div style={{ marginTop: '1.4rem' }}>
          {tab === 'clave' ? (
            <Card>
              <CardHead
                title="Cambiar contraseña"
                desc="Usa entre 5 y 15 caracteres. Combina letras y números."
              />
              <div className="card-body">
                <div className="form-grid one">
                  <Field label="Clave actual">
                    <Input
                      type="password"
                      placeholder="••••••••"
                      value={claveActual}
                      onChange={(e) => setClaveActual(e.target.value)}
                    />
                  </Field>
                  <Field label="Nueva clave" hint="Mínimo 5 y máximo 15 caracteres.">
                    <Input
                      type="password"
                      placeholder="••••••••"
                      maxLength={15}
                      value={nueva}
                      onChange={(e) => setNueva(e.target.value)}
                    />
                  </Field>
                  <Field label="Confirmar clave">
                    <Input
                      type="password"
                      placeholder="••••••••"
                      maxLength={15}
                      value={confirmaClave}
                      onChange={(e) => setConfirmaClave(e.target.value)}
                    />
                    {confirmaClave && nueva !== confirmaClave && (
                      <span className="hint" style={{ color: 'var(--destructive)' }}>
                        Las claves no coinciden.
                      </span>
                    )}
                  </Field>
                </div>
              </div>
              <div className="card-foot">
                <div className="grow" />
                <Btn
                  variant="primary"
                  icon="lock"
                  onClick={guardarClave}
                  disabled={!claveOk || cargando}
                >
                  Actualizar clave
                </Btn>
              </div>
            </Card>
          ) : (
            <Card>
              <CardHead
                title="Cambiar correo electrónico"
                desc="Recibirás notificaciones y constancias en este correo."
              />
              <div className="card-body">
                <div className="form-grid one">
                  <Field label="Correo actual">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Icon name="mail" size={16} style={{ color: 'var(--muted-foreground)' }} />
                      <Plain value={correoActual} />
                    </div>
                  </Field>
                  <Field label="Clave (para confirmar)">
                    <Input
                      type="password"
                      placeholder="••••••••"
                      value={clave}
                      onChange={(e) => setClave(e.target.value)}
                    />
                  </Field>
                  <Field label="Nuevo correo">
                    <Input
                      type="email"
                      placeholder="nuevo@correo.com"
                      value={correo}
                      onChange={(e) => setCorreo(e.target.value)}
                    />
                  </Field>
                  <Field label="Confirmar correo">
                    <Input
                      type="email"
                      placeholder="nuevo@correo.com"
                      value={confirmaCorreo}
                      onChange={(e) => setConfirmaCorreo(e.target.value)}
                    />
                    {confirmaCorreo && correo !== confirmaCorreo && (
                      <span className="hint" style={{ color: 'var(--destructive)' }}>
                        Los correos no coinciden.
                      </span>
                    )}
                  </Field>
                </div>
              </div>
              <div className="card-foot">
                <div className="grow" />
                <Btn
                  variant="primary"
                  icon="mail"
                  onClick={guardarCorreo}
                  disabled={!correoOk || cargando}
                >
                  Actualizar correo
                </Btn>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
