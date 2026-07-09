import { useEffect, useState } from 'react'
import {
  Card,
  CardHead,
  Btn,
  Field,
  Input,
  Plain,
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
import {
  getEtnias,
  getDiscapacidades,
  getEstadosCiviles,
  getTiposInstitucion,
  getEspecialidades,
  getUbicaciones,
  type Opcion,
} from '@/lib/catalogos'
import { mensajeDeError } from '@/lib/parseError'

type Tab = 'datos' | 'ubicacion' | 'laborales' | 'academica' | 'contacto' | 'acceso'

const TIPOS_INTERNET = ['Fijo ABA', 'Satelital', 'Fibra Óptica', 'Datos Móviles']
const TIPOS_DISPOSITIVO = [
  'Teléfono Inteligente',
  'Computadora Portátil',
  'Canaima',
  'Tablet',
  'Computadora de Escritorio',
]
const parseCsv = (v: string) =>
  v
    ? v
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : []
const toggleCsv = (csv: string, op: string) => {
  const arr = parseCsv(csv)
  const next = arr.includes(op) ? arr.filter((x) => x !== op) : [...arr, op]
  return next.join(', ')
}

// SICE almacena estos campos como 'S' / 'N' (un carácter), no 'SI'/'NO'.
const SI_NO = [
  { value: '', label: '— Seleccione —' },
  { value: 'S', label: 'Sí' },
  { value: 'N', label: 'No' },
]
const CARGOS = ['Obrero', 'Administrativo', 'Docente']

/** Antepone una opción placeholder a un catálogo cargado. */
const conPlaceholder = (opts: Opcion[]): Opcion[] => [
  { value: '', label: '— Seleccione —' },
  ...opts,
]

/** Carga ubicaciones hijas de un padre; sin padre resuelve a lista vacía. */
const cargarHijas = (tipo: 'municipio' | 'parroquia', padre: string): Promise<Opcion[]> =>
  padre ? getUbicaciones(tipo, padre) : Promise.resolve([])

/**
 * Carga las parroquias de un municipio. El backend (apiv2 → DataService::ubicacion)
 * filtra parroquias por estado Y municipio, por lo que el `padre` debe ser
 * "codest,codmun"; pasar sólo el municipio devuelve siempre una lista vacía.
 */
const cargarParroquias = (estado: string, municipio: string): Promise<Opcion[]> =>
  estado && municipio ? getUbicaciones('parroquia', `${estado},${municipio}`) : Promise.resolve([])

/**
 * Expediente del estudiante: consulta y actualiza todo el expediente de SICE
 * (equivalente al formulario de ingreso). GET/PUT /estudiante/datos. El PUT valida
 * con allowlist en backend; sólo viajan los campos que el legacy realmente escribe.
 */
export function Expediente() {
  const { cuenta } = useAuth()
  const [tab, setTab] = useState<Tab>('datos')
  const [form, setForm] = useState<ExpedienteForm>(EXPEDIENTE_VACIO)
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')

  // Catálogos
  const [etnias, setEtnias] = useState<Opcion[]>([])
  const [discapacidades, setDiscapacidades] = useState<Opcion[]>([])
  const [estadosCiviles, setEstadosCiviles] = useState<Opcion[]>([])
  const [tiposInstitucion, setTiposInstitucion] = useState<Opcion[]>([])
  const [especialidades, setEspecialidades] = useState<Opcion[]>([])
  const [estados, setEstados] = useState<Opcion[]>([])

  // Ubicaciones encadenadas (municipios/parroquias dependen del padre seleccionado).
  const [munNac, setMunNac] = useState<Opcion[]>([])
  const [parNac, setParNac] = useState<Opcion[]>([])
  const [munHab, setMunHab] = useState<Opcion[]>([])
  const [parHab, setParHab] = useState<Opcion[]>([])
  const [munOpc, setMunOpc] = useState<Opcion[]>([])
  const [parOpc, setParOpc] = useState<Opcion[]>([])

  // Carga inicial: expediente + catálogos base.
  useEffect(() => {
    let vivo = true
    void getExpediente()
      .then((f) => {
        if (vivo) setForm(f)
      })
      .catch((e) => {
        if (vivo)
          setError(
            mensajeDeError(e, 'No se pudo cargar el expediente (SICE no respondió a tiempo).')
          )
      })
      .finally(() => {
        if (vivo) setCargando(false)
      })

    void getEtnias().then((d) => vivo && setEtnias(conPlaceholder(d)))
    void getDiscapacidades().then((d) => vivo && setDiscapacidades(conPlaceholder(d)))
    void getEstadosCiviles().then((d) => vivo && setEstadosCiviles(conPlaceholder(d)))
    void getTiposInstitucion().then((d) => vivo && setTiposInstitucion(conPlaceholder(d)))
    void getEspecialidades().then((d) => vivo && setEspecialidades(conPlaceholder(d)))
    void getUbicaciones('estado').then((d) => vivo && setEstados(conPlaceholder(d)))

    return () => {
      vivo = false
    }
  }, [])

  // Municipios/parroquias dependientes del estado/municipio seleccionado en cada bloque.
  // Si no hay padre, se resuelve a lista vacía (el setState siempre va dentro de .then,
  // nunca síncrono dentro del efecto: respeta react-hooks/set-state-in-effect).
  useEffect(() => {
    let vivo = true
    void cargarHijas('municipio', form.pais_est).then((d) => vivo && setMunNac(d))
    return () => {
      vivo = false
    }
  }, [form.pais_est])

  useEffect(() => {
    let vivo = true
    void cargarParroquias(form.pais_est, form.est_mun).then((d) => vivo && setParNac(d))
    return () => {
      vivo = false
    }
  }, [form.pais_est, form.est_mun])

  useEffect(() => {
    let vivo = true
    void cargarHijas('municipio', form.est_hab).then((d) => vivo && setMunHab(d))
    return () => {
      vivo = false
    }
  }, [form.est_hab])

  useEffect(() => {
    let vivo = true
    void cargarParroquias(form.est_hab, form.mun_hab).then((d) => vivo && setParHab(d))
    return () => {
      vivo = false
    }
  }, [form.est_hab, form.mun_hab])

  useEffect(() => {
    let vivo = true
    void cargarHijas('municipio', form.est_op).then((d) => vivo && setMunOpc(d))
    return () => {
      vivo = false
    }
  }, [form.est_op])

  useEffect(() => {
    let vivo = true
    void cargarParroquias(form.est_op, form.mun_op).then((d) => vivo && setParOpc(d))
    return () => {
      vivo = false
    }
  }, [form.est_op, form.mun_op])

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
  // Egresado sin inscripción vigente: puede ver el expediente pero no modificarlo.
  const soloLectura = (cuenta?.es_graduado ?? false) && !esEstudiante
  const ac = form.academicos

  return (
    <div className="fade-in">
      <div className="page-head">
        <h1>Expediente del estudiante</h1>
        <p>
          {soloLectura
            ? 'Consulta de tus datos registrados en el sistema (solo lectura).'
            : 'Consulta y actualiza todos tus datos registrados en el sistema.'}
        </p>
      </div>

      {soloLectura && (
        <div className="info-banner" style={{ marginBottom: '1.2rem' }}>
          <Icon name="info" size={18} />
          Vista de solo lectura: como egresado puedes consultar tu expediente pero no modificarlo.
        </div>
      )}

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
            { id: 'laborales', label: 'Datos laborales' },
            { id: 'academica', label: 'Acreditación académica' },
            { id: 'contacto', label: 'Contacto' },
            { id: 'acceso', label: 'Acceso tecnológico' },
          ]}
          active={tab}
          onChange={(id) => setTab(id as Tab)}
        />

        {/* En modo solo lectura (egresado) el fieldset deshabilita todos los campos. */}
        <fieldset
          disabled={soloLectura}
          style={{
            border: 0,
            padding: 0,
            margin: 0,
            minInlineSize: 'auto',
            display: 'grid',
            gap: '1.4rem',
          }}
        >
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
                      <SelectOptions options={['', 'MASCULINO', 'FEMENINO']} />
                    </Select>
                  </Field>
                  <Field label="Fecha de nacimiento">
                    <Input
                      value={form.fecha_otro}
                      onChange={(e) => set('fecha_otro')(e.target.value)}
                      placeholder="dd/mm/aaaa"
                    />
                  </Field>
                  <Field label="Estado civil">
                    <Select
                      value={form.cod_estado_civil}
                      onChange={(e) => set('cod_estado_civil')(e.target.value)}
                    >
                      <SelectOptions options={estadosCiviles} />
                    </Select>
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
                  <Field label="Etnia">
                    <Select value={form.etnia} onChange={(e) => set('etnia')(e.target.value)}>
                      <SelectOptions options={etnias} />
                    </Select>
                  </Field>
                  <Field label="Discapacidad">
                    <Select
                      value={form.discapacidad}
                      onChange={(e) => set('discapacidad')(e.target.value)}
                    >
                      <SelectOptions options={discapacidades} />
                    </Select>
                  </Field>
                  <Field label="¿Afrodescendiente?">
                    <Select
                      value={form.afrodescendiente}
                      onChange={(e) => set('afrodescendiente')(e.target.value)}
                    >
                      <SelectOptions options={SI_NO} />
                    </Select>
                  </Field>
                  {form.afrodescendiente === 'S' && (
                    <Field label="Especifique">
                      <Input
                        value={form.afro_especifique}
                        onChange={(e) => set('afro_especifique')(e.target.value)}
                      />
                    </Field>
                  )}
                  <Field label="Plantel de procedencia" span2>
                    <Input value={form.liceo} onChange={(e) => set('liceo')(e.target.value)} />
                  </Field>
                </div>
              </div>
            </Card>
          )}

          {tab === 'ubicacion' && (
            <Card>
              <CardHead
                title="Ubicación"
                desc="Direcciones de nacimiento, habitación y opcional."
              />
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column' }}>
                <Field label="Nacionalidad">
                  <Select
                    value={form.nacionalidad}
                    onChange={(e) => set('nacionalidad')(e.target.value)}
                  >
                    <SelectOptions options={['', 'VENEZOLANO', 'EXTRANJERO']} />
                  </Select>
                </Field>

                <hr className="divider" />
                <SectionTitle icon="mapPin">Lugar de nacimiento</SectionTitle>
                <div className="form-grid">
                  <Field label="Estado">
                    <Select value={form.pais_est} onChange={(e) => set('pais_est')(e.target.value)}>
                      <SelectOptions options={estados} />
                    </Select>
                  </Field>
                  <Field label="Municipio">
                    <Select value={form.est_mun} onChange={(e) => set('est_mun')(e.target.value)}>
                      <SelectOptions options={conPlaceholder(munNac)} />
                    </Select>
                  </Field>
                  <Field label="Parroquia">
                    <Select
                      value={form.ciudad_parro}
                      onChange={(e) => set('ciudad_parro')(e.target.value)}
                    >
                      <SelectOptions options={conPlaceholder(parNac)} />
                    </Select>
                  </Field>
                  <Field label="Dirección" span2>
                    <Input
                      value={form.txdir_nac}
                      onChange={(e) => set('txdir_nac')(e.target.value)}
                    />
                  </Field>
                </div>

                <hr className="divider" />
                <SectionTitle icon="mapPin">Dirección de habitación</SectionTitle>
                <div className="form-grid">
                  <Field label="Estado">
                    <Select value={form.est_hab} onChange={(e) => set('est_hab')(e.target.value)}>
                      <SelectOptions options={estados} />
                    </Select>
                  </Field>
                  <Field label="Municipio">
                    <Select value={form.mun_hab} onChange={(e) => set('mun_hab')(e.target.value)}>
                      <SelectOptions options={conPlaceholder(munHab)} />
                    </Select>
                  </Field>
                  <Field label="Parroquia">
                    <Select
                      value={form.parro_hab}
                      onChange={(e) => set('parro_hab')(e.target.value)}
                    >
                      <SelectOptions options={conPlaceholder(parHab)} />
                    </Select>
                  </Field>
                  <Field label="Dirección" span2>
                    <Input
                      value={form.txdir_hab}
                      onChange={(e) => set('txdir_hab')(e.target.value)}
                    />
                  </Field>
                </div>

                <hr className="divider" />
                <SectionTitle icon="mapPin">Dirección opcional</SectionTitle>
                <div className="form-grid">
                  <Field label="Estado">
                    <Select value={form.est_op} onChange={(e) => set('est_op')(e.target.value)}>
                      <SelectOptions options={estados} />
                    </Select>
                  </Field>
                  <Field label="Municipio">
                    <Select value={form.mun_op} onChange={(e) => set('mun_op')(e.target.value)}>
                      <SelectOptions options={conPlaceholder(munOpc)} />
                    </Select>
                  </Field>
                  <Field label="Parroquia">
                    <Select value={form.parro_op} onChange={(e) => set('parro_op')(e.target.value)}>
                      <SelectOptions options={conPlaceholder(parOpc)} />
                    </Select>
                  </Field>
                  <Field label="Dirección" span2>
                    <Input
                      value={form.txdir_op}
                      onChange={(e) => set('txdir_op')(e.target.value)}
                    />
                  </Field>
                </div>
              </div>
            </Card>
          )}

          {tab === 'laborales' && (
            <Card>
              <CardHead title="Datos laborales" desc="Situación laboral del estudiante." />
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column' }}>
                <div className="form-grid">
                  <Field label="¿Trabajador de la educación?">
                    <Select
                      value={form.trabajador_educacion}
                      onChange={(e) => set('trabajador_educacion')(e.target.value)}
                    >
                      <SelectOptions options={SI_NO} />
                    </Select>
                  </Field>
                </div>

                {form.trabajador_educacion === 'S' && (
                  <>
                    <hr className="divider" />
                    <SectionTitle icon="briefcase">Datos del empleo</SectionTitle>
                    <div className="form-grid">
                      <Field label="Lugar / institución" span2>
                        <Input
                          value={form.lugar_trabajo}
                          onChange={(e) => set('lugar_trabajo')(e.target.value)}
                        />
                      </Field>
                      <Field label="Tipo de institución">
                        <Select
                          value={form.cod_tipo_institucion}
                          onChange={(e) => set('cod_tipo_institucion')(e.target.value)}
                        >
                          <SelectOptions options={tiposInstitucion} />
                        </Select>
                      </Field>
                      <Field label="Cargo">
                        <Select value={form.cargo} onChange={(e) => set('cargo')(e.target.value)}>
                          <SelectOptions options={['', ...CARGOS]} />
                        </Select>
                      </Field>
                      {form.cargo === 'Docente' && (
                        <Field label="Especialidad" span2>
                          <Select
                            value={form.cod_especialidad}
                            onChange={(e) => set('cod_especialidad')(e.target.value)}
                          >
                            <SelectOptions options={especialidades} />
                          </Select>
                        </Field>
                      )}
                    </div>
                  </>
                )}

                {form.trabajador_educacion === 'N' && (
                  <>
                    <hr className="divider" />
                    <div className="form-grid">
                      <Field label="Comuna" span2>
                        <Input
                          value={form.comuna}
                          onChange={(e) => set('comuna')(e.target.value)}
                        />
                      </Field>
                    </div>
                  </>
                )}
              </div>
            </Card>
          )}

          {tab === 'academica' && (
            <Card>
              <CardHead
                title="Acreditación académica"
                desc="Títulos obtenidos y ficha académica institucional (solo lectura)."
              />
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column' }}>
                <SectionTitle icon="graduation">Pregrado</SectionTitle>
                <div className="form-grid">
                  <Field label="Título de pregrado">
                    <Input
                      value={form.titulo_pregrado}
                      onChange={(e) => set('titulo_pregrado')(e.target.value)}
                    />
                  </Field>
                  <Field label="Institución">
                    <Input
                      value={form.institucion_pregrado}
                      onChange={(e) => set('institucion_pregrado')(e.target.value)}
                    />
                  </Field>
                  <Field label="Año">
                    <Input
                      value={form.ano_pregrado}
                      onChange={(e) => set('ano_pregrado')(e.target.value)}
                      inputMode="numeric"
                    />
                  </Field>
                </div>

                <hr className="divider" />
                <SectionTitle icon="graduation">Postgrado</SectionTitle>
                <div className="form-grid">
                  <Field label="Título de postgrado">
                    <Input
                      value={form.titulo_postgrado}
                      onChange={(e) => set('titulo_postgrado')(e.target.value)}
                    />
                  </Field>
                  <Field label="Institución">
                    <Input
                      value={form.institucion_postgrado}
                      onChange={(e) => set('institucion_postgrado')(e.target.value)}
                    />
                  </Field>
                  <Field label="Año">
                    <Input
                      value={form.ano_postgrado}
                      onChange={(e) => set('ano_postgrado')(e.target.value)}
                      inputMode="numeric"
                    />
                  </Field>
                </div>

                <hr className="divider" />
                <SectionTitle icon="bookOpen">Ficha académica (solo lectura)</SectionTitle>
                <div className="form-grid">
                  <Field label="Mención / PNF">
                    <Plain value={ac.nom_mencion || '—'} />
                  </Field>
                  <Field label="Condición">
                    <Plain value={ac.des_condicion || '—'} />
                  </Field>
                  <Field label="Sede">
                    <Plain value={ac.cod_sede || '—'} />
                  </Field>
                  <Field label="Período de ingreso">
                    <Plain value={ac.periodo_ingreso || '—'} />
                  </Field>
                  <Field label="RUSNIES">
                    <Plain value={ac.rusnies || '—'} />
                  </Field>
                  <Field label="Instrucción (bachiller)">
                    <Plain value={ac.instruccion || '—'} />
                  </Field>
                </div>
              </div>
            </Card>
          )}

          {tab === 'contacto' && (
            <Card>
              <CardHead
                title="Contacto de emergencia"
                desc="Persona a contactar en caso de emergencia."
              />
              <div className="card-body">
                <div className="form-grid">
                  <Field label="Nombre del contacto">
                    <Input
                      value={form.contacto_emergencia_nombre}
                      onChange={(e) => set('contacto_emergencia_nombre')(e.target.value)}
                    />
                  </Field>
                  <Field label="Teléfono del contacto">
                    <Input
                      value={form.contacto_emergencia_tlf}
                      onChange={(e) => set('contacto_emergencia_tlf')(e.target.value)}
                    />
                  </Field>
                </div>
              </div>
            </Card>
          )}

          {tab === 'acceso' && (
            <Card>
              <CardHead
                title="Acceso tecnológico"
                desc="Conectividad y dispositivos del estudiante."
              />
              <div
                className="card-body"
                style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}
              >
                <div className="form-grid">
                  <Field label="¿Disposición multimodal?">
                    <Select
                      value={form.multimodal}
                      onChange={(e) => set('multimodal')(e.target.value)}
                    >
                      <SelectOptions options={SI_NO} />
                    </Select>
                  </Field>
                </div>

                <div className="form-grid">
                  <Field label="¿Acceso a internet?">
                    <Select value={form.internet} onChange={(e) => set('internet')(e.target.value)}>
                      <SelectOptions options={SI_NO} />
                    </Select>
                  </Field>
                </div>

                {form.internet === 'S' && (
                  <Field label="Tipo(s) de internet" span2>
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '0.5rem',
                        paddingTop: '0.25rem',
                      }}
                    >
                      {TIPOS_INTERNET.map((op) => {
                        const checked = parseCsv(form.internet_tipos).includes(op)
                        return (
                          <label
                            key={op}
                            className="radio"
                            style={{
                              border: `1px solid ${checked ? 'var(--primary)' : 'var(--border)'}`,
                              borderRadius: 'var(--radius)',
                              padding: '0.35rem 0.75rem',
                              background: checked
                                ? 'color-mix(in srgb, var(--primary) 10%, transparent)'
                                : 'var(--card)',
                            }}
                          >
                            <input
                              type="checkbox"
                              className="cbx"
                              checked={checked}
                              onChange={() =>
                                set('internet_tipos')(toggleCsv(form.internet_tipos, op))
                              }
                            />
                            {op}
                          </label>
                        )
                      })}
                    </div>
                  </Field>
                )}

                <div className="form-grid">
                  <Field label="¿Posee dispositivo tecnológico?">
                    <Select
                      value={form.dispositivo}
                      onChange={(e) => set('dispositivo')(e.target.value)}
                    >
                      <SelectOptions options={SI_NO} />
                    </Select>
                  </Field>
                </div>

                {form.dispositivo === 'S' && (
                  <Field label="Dispositivo(s)" span2>
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '0.5rem',
                        paddingTop: '0.25rem',
                      }}
                    >
                      {TIPOS_DISPOSITIVO.map((op) => {
                        const checked = parseCsv(form.dispositivo_tipos).includes(op)
                        return (
                          <label
                            key={op}
                            className="radio"
                            style={{
                              border: `1px solid ${checked ? 'var(--primary)' : 'var(--border)'}`,
                              borderRadius: 'var(--radius)',
                              padding: '0.35rem 0.75rem',
                              background: checked
                                ? 'color-mix(in srgb, var(--primary) 10%, transparent)'
                                : 'var(--card)',
                            }}
                          >
                            <input
                              type="checkbox"
                              className="cbx"
                              checked={checked}
                              onChange={() =>
                                set('dispositivo_tipos')(toggleCsv(form.dispositivo_tipos, op))
                              }
                            />
                            {op}
                          </label>
                        )
                      })}
                    </div>
                  </Field>
                )}
              </div>
            </Card>
          )}
        </fieldset>

        {!soloLectura && (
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
