import { useEffect, useState } from 'react'
import {
  Card,
  CardHead,
  Btn,
  Badge,
  Field,
  Input,
  Select,
  SelectOptions,
  TabsLine,
  SectionTitle,
} from '@/components/docline-ui'
import { Icon } from '@/components/Icon'
import { useAuth } from '@/lib/auth'
import {
  getExpediente,
  guardarExpediente,
  EXPEDIENTE_VACIO,
  type ExpedienteForm,
} from '@/lib/expediente'
import { mensajeDeError } from '@/lib/parseError'

const ETNIAS = ['SIN INFORMACIÓN', 'Kariña', 'Warao', 'Wayúu', 'Pemón', 'No aplica']
const DISCAPACIDADES = ['NINGUNA', 'VISUAL', 'AUDITIVA', 'MOTORA', 'INTELECTUAL']

/**
 * Expediente del estudiante: consulta y actualiza datos personales / ubicación.
 * GET/PUT /estudiante/datos → SICE real. El PUT valida con allowlist en backend.
 */
export function Expediente() {
  const { cuenta } = useAuth()
  const [tab, setTab] = useState<'datos' | 'ubicacion' | 'roles'>('datos')
  const [form, setForm] = useState<ExpedienteForm>(EXPEDIENTE_VACIO)
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    let vivo = true
    getExpediente()
      .then((f) => vivo && setForm(f))
      .catch(
        (e) =>
          vivo &&
          setError(
            mensajeDeError(e, 'No se pudo cargar el expediente (SICE no respondió a tiempo).')
          )
      )
      .finally(() => vivo && setCargando(false))
    return () => {
      vivo = false
    }
  }, [])

  const set = (k: keyof ExpedienteForm) => (v: string) => {
    setForm((f) => ({ ...f, [k]: v }))
    setAviso('')
  }

  async function guardar() {
    setError('')
    setAviso('')
    setGuardando(true)
    try {
      const ok = await guardarExpediente(form)
      setAviso(ok ? 'Datos actualizados.' : 'SICE rechazó la actualización.')
      if (!ok) setError('No se pudo actualizar el expediente.')
    } catch (e) {
      setError(mensajeDeError(e, 'No se pudo actualizar el expediente.'))
    } finally {
      setGuardando(false)
    }
  }

  const esEstudiante = cuenta?.es_estudiante ?? false
  const esDocente = cuenta?.es_docente ?? false

  return (
    <div className="fade-in">
      <div className="page-head">
        <h1>Expediente del estudiante</h1>
        <p>Consulta y actualiza tus datos personales y de ubicación.</p>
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
      {aviso && (
        <div className="info-banner" style={{ marginBottom: '1.2rem' }}>
          <Icon name="check" size={18} />
          {aviso}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.4rem' }}>
        <TabsLine
          tabs={[
            { id: 'datos', label: 'Datos personales' },
            { id: 'ubicacion', label: 'Ubicación' },
            { id: 'roles', label: 'Roles' },
          ]}
          active={tab}
          onChange={(id) => setTab(id as typeof tab)}
        />

        {tab === 'datos' && (
          <Card>
            <CardHead
              title="Datos personales"
              desc="Información de identidad y contacto del estudiante."
            />
            <div className="card-body">
              <div className="form-grid">
                <Field label="Cédula de identidad">
                  <Input value={cuenta?.cedula ?? ''} readOnly />
                </Field>
                <Field label="Sexo">
                  <Select value={form.sexo} onChange={(e) => set('sexo')(e.target.value)}>
                    <SelectOptions options={['MASCULINO', 'FEMENINO']} />
                  </Select>
                </Field>
                <Field label="Fecha de nacimiento">
                  <Input
                    value={form.fecha_otro}
                    onChange={(e) => set('fecha_otro')(e.target.value)}
                    placeholder="dd/mm/aaaa"
                  />
                </Field>
                <Field label="Teléfono celular">
                  <Input value={form.tlfcel} onChange={(e) => set('tlfcel')(e.target.value)} />
                </Field>
                <Field label="Teléfono de residencia">
                  <Input value={form.tlf} onChange={(e) => set('tlf')(e.target.value)} />
                </Field>
                <Field label="Otro teléfono">
                  <Input value={form.tlfop} onChange={(e) => set('tlfop')(e.target.value)} />
                </Field>
                <Field label="Correo electrónico">
                  <Input
                    type="email"
                    value={form.email}
                    onChange={(e) => set('email')(e.target.value)}
                  />
                </Field>
                <Field label="Plantel de procedencia" span2>
                  <Input value={form.liceo} onChange={(e) => set('liceo')(e.target.value)} />
                </Field>
                <Field label="Etnia">
                  <Select value={form.etnia} onChange={(e) => set('etnia')(e.target.value)}>
                    <SelectOptions options={ETNIAS} />
                  </Select>
                </Field>
                <Field label="Discapacidad">
                  <Select
                    value={form.discapacidad}
                    onChange={(e) => set('discapacidad')(e.target.value)}
                  >
                    <SelectOptions options={DISCAPACIDADES} />
                  </Select>
                </Field>
              </div>
            </div>
          </Card>
        )}

        {tab === 'ubicacion' && (
          <Card>
            <CardHead
              title="Ubicación"
              desc="Dirección de origen y nacionalidad registradas en el sistema."
            />
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column' }}>
              <Field label="Nacionalidad">
                <Select
                  value={form.nacionalidad}
                  onChange={(e) => set('nacionalidad')(e.target.value)}
                >
                  <SelectOptions options={['VENEZOLANO', 'EXTRANJERO']} />
                </Select>
              </Field>
              <hr className="divider" />
              <SectionTitle icon="mapPin">Dirección de origen</SectionTitle>
              <div className="form-grid">
                <Field label="Estado / País">
                  <Input value={form.pais_est} onChange={(e) => set('pais_est')(e.target.value)} />
                </Field>
                <Field label="Municipio">
                  <Input value={form.est_mun} onChange={(e) => set('est_mun')(e.target.value)} />
                </Field>
                <Field label="Parroquia / Ciudad">
                  <Input
                    value={form.ciudad_parro}
                    onChange={(e) => set('ciudad_parro')(e.target.value)}
                  />
                </Field>
                <Field label="Dirección" span2>
                  <Input
                    value={form.txdir_nac}
                    onChange={(e) => set('txdir_nac')(e.target.value)}
                  />
                </Field>
              </div>
            </div>
          </Card>
        )}

        {tab === 'roles' && (
          <Card>
            <CardHead title="Roles" desc="Vínculos activos con la institución." />
            <div
              className="card-body"
              style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}
            >
              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                {esEstudiante && (
                  <Badge variant="primary" dot>
                    Estudiante
                  </Badge>
                )}
                {esDocente && (
                  <Badge variant="primary" dot>
                    Docente
                  </Badge>
                )}
                {!esEstudiante && !esDocente && <Badge variant="muted">Personal</Badge>}
              </div>
              <span className="muted" style={{ fontSize: '0.82rem' }}>
                Los roles se asignan en Control de Estudios y no son editables desde aquí.
              </span>
            </div>
          </Card>
        )}

        {tab !== 'roles' && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <Btn variant="primary" icon="check" onClick={guardar} disabled={guardando || cargando}>
              {guardando ? 'Guardando…' : 'Guardar cambios'}
            </Btn>
          </div>
        )}
      </div>
    </div>
  )
}
