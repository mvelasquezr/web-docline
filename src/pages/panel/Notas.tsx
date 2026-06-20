import { useEffect, useMemo, useState } from 'react'
import { Card, CardHead, Btn, Field, Select } from '@/components/docline-ui'
import { Icon } from '@/components/Icon'
import {
  getPeriodos,
  getMaterias,
  getSecciones,
  getEstudiantes,
  guardarNotas,
  getMunicipios,
  campo,
  moduloDeCodigo,
  type RegistroSice,
} from '@/lib/notas'
import { descargarExcel } from '@/lib/excel'
import { getEstados, getSedes, type Estado, type AulaTaller } from '@/lib/catalogos'

interface Fila extends RegistroSice {
  _nota: string
}

/** ¿La fila es de solo lectura? (convalidación / equivalencia / retiro). */
function bloqueada(obs: string): boolean {
  const o = obs.toUpperCase()
  return /CONVALIDACION|EQUIVALENCIA|TRANSFERENCIA|ACREDITABLE|RETIRO/.test(o)
}

export function Notas() {
  const [estados, setEstados] = useState<Estado[]>([])
  const [aulas, setAulas] = useState<AulaTaller[]>([])
  const [municipios, setMunicipios] = useState<Array<{ codigo: string; nombre: string }>>([])
  const [estado, setEstado] = useState('') // estado (entidad) seleccionado
  const [municipio, setMunicipio] = useState('') // municipio (codmun) seleccionado
  const [sede, setSede] = useState('') // aula taller (cod_sede) seleccionada
  const [periodos, setPeriodos] = useState<RegistroSice[]>([])
  const [periodo, setPeriodo] = useState('')
  const [periodoTxt, setPeriodoTxt] = useState('')
  const [materias, setMaterias] = useState<RegistroSice[]>([])
  const [materiaCodigo, setMateriaCodigo] = useState('')
  const [secciones, setSecciones] = useState<RegistroSice[]>([])
  const [seccion, setSeccion] = useState('')
  const [filas, setFilas] = useState<Fila[]>([])
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')

  const modulo = materiaCodigo ? moduloDeCodigo(materiaCodigo) : ''
  const materiaSel = materias.find((m) => campo(m, 'codigo') === materiaCodigo)

  // Estados que tienen al menos un aula taller (para filtrar el selector).
  const estadosConAula = useMemo(
    () => estados.filter((e) => aulas.some((a) => String(a.codest) === e.codigo)),
    [estados, aulas]
  )
  // Municipios del estado seleccionado que tienen aula taller.
  const municipiosConSede = useMemo(
    () =>
      municipios.filter((m) =>
        aulas.some((a) => String(a.codest) === estado && String(a.codmun) === m.codigo)
      ),
    [municipios, aulas, estado]
  )
  // Aulas taller del estado + municipio seleccionados.
  const aulasDelMunicipio = useMemo(
    () => aulas.filter((a) => String(a.codest) === estado && String(a.codmun) === municipio),
    [aulas, estado, municipio]
  )

  // Carga inicial: estados + aulas taller. Por defecto se selecciona Cumaná (cod_sede 1),
  // su estado y municipio, se cargan los municipios de ese estado y sus períodos.
  useEffect(() => {
    Promise.all([getEstados(), getSedes()])
      .then(([es, au]) => {
        setEstados(es)
        setAulas(au)
        const def = au.find((a) => String(a.codigo) === '1') ?? au[0]
        if (def) {
          setEstado(String(def.codest))
          setMunicipio(String(def.codmun))
          setSede(String(def.codigo))
          void getMunicipios(String(def.codest)).then(setMunicipios)
          getPeriodos(String(def.codigo))
            .then(setPeriodos)
            .catch(() => setError('No se pudieron cargar los períodos.'))
        }
      })
      .catch(() => setError('No se pudieron cargar las sedes (aulas taller).'))
  }, [])

  function resetDesde(nivel: 'periodo' | 'materia' | 'seccion') {
    if (nivel === 'periodo') {
      setMaterias([])
      setMateriaCodigo('')
    }
    if (nivel === 'periodo' || nivel === 'materia') {
      setSecciones([])
      setSeccion('')
    }
    setFilas([])
    setAviso('')
  }

  // Estado (entidad) → carga sus municipios; resetea municipio/aula y debajo.
  function cambiarEstado(v: string) {
    setEstado(v)
    setMunicipio('')
    setMunicipios([])
    setSede('')
    setPeriodos([])
    setPeriodo('')
    setPeriodoTxt('')
    resetDesde('periodo')
    setError('')
    if (v)
      getMunicipios(v)
        .then(setMunicipios)
        .catch(() => setError('No se pudieron cargar los municipios.'))
  }

  // Municipio → filtra las aulas taller; resetea la selección de aula y debajo.
  function cambiarMunicipio(v: string) {
    setMunicipio(v)
    setSede('')
    setPeriodos([])
    setPeriodo('')
    setPeriodoTxt('')
    resetDesde('periodo')
    setError('')
  }

  // Aula taller (cod_sede) → carga sus períodos.
  function cambiarAula(v: string) {
    setSede(v)
    setPeriodos([])
    setPeriodo('')
    setPeriodoTxt('')
    resetDesde('periodo')
    setError('')
    if (v)
      getPeriodos(v)
        .then(setPeriodos)
        .catch(() => setError('No se pudieron cargar los períodos.'))
  }

  function cambiarPeriodo(v: string) {
    setPeriodo(v)
    setPeriodoTxt(
      campo(periodos.find((p) => campo(p, 'cod_per_academico') === v) ?? {}, 'per_academicopnf')
    )
    resetDesde('periodo')
    if (v)
      getMaterias(v)
        .then(setMaterias)
        .catch(() => setError('No se pudieron cargar las materias.'))
  }

  function cambiarMateria(codigo: string) {
    setMateriaCodigo(codigo)
    resetDesde('materia')
    const mod = codigo ? moduloDeCodigo(codigo) : ''
    if (mod)
      getSecciones(periodo, mod)
        .then(setSecciones)
        .catch(() => setError('No se pudieron cargar las secciones.'))
  }

  function cambiarSeccion(v: string) {
    setSeccion(v)
    setFilas([])
    setAviso('')
    if (!v) return
    setCargando(true)
    getEstudiantes({ periodo, modulo, seccion: v, sede })
      .then((rows) => setFilas(rows.map((r) => ({ ...r, _nota: campo(r, 'cod_nota_letra') }))))
      .catch(() => setError('No se pudieron cargar los estudiantes.'))
      .finally(() => setCargando(false))
  }

  function setNota(i: number, v: string) {
    const n = [...filas]
    n[i] = { ...n[i], _nota: v.replace(/[^0-9]/g, '').slice(0, 2) }
    setFilas(n)
  }

  const stats = useMemo(() => {
    const ns = filas.map((f) => Number(f._nota)).filter((n) => !isNaN(n) && n > 0)
    const prom = ns.length ? (ns.reduce((a, b) => a + b, 0) / ns.length).toFixed(2) : '—'
    const aprob = filas.filter((f) => Number(f._nota) >= 10).length
    return { prom, aprob }
  }, [filas])

  async function guardar() {
    setError('')
    setAviso('')
    // valores = "cod_inscripcion,NN;…" solo de filas editables con nota numérica.
    const pares = filas
      .filter(
        (f) => !bloqueada(campo(f, 'obs_notas')) && /^\d{1,2}$/.test(f._nota) && Number(f._nota) > 0
      )
      .map((f) => `${campo(f, 'cod_inscripcion')},${f._nota.padStart(2, '0')}`)
    if (pares.length === 0) {
      setError('No hay notas para guardar.')
      return
    }
    setCargando(true)
    try {
      const res = await guardarNotas({
        periodo,
        periodotxt: periodoTxt,
        modulo,
        seccion,
        sede,
        valores: pares.join(';'),
      })
      if (String(res?.[0]) === '403')
        setError('El período está cerrado: no se admiten cambios de notas.')
      else if (String(res?.[0]) === '1') setAviso('Notas guardadas correctamente.')
      else setError('No se pudieron guardar las notas.')
    } catch {
      setError('No se pudieron guardar las notas.')
    } finally {
      setCargando(false)
    }
  }

  async function descargarNomina() {
    setError('')
    if (filas.length === 0) return
    const rows = filas.map((f, i) => ({
      Nº: i + 1,
      Cédula: campo(f, 'cedula_estudiante'),
      Apellidos: campo(f, 'ape_estudiante'),
      Nombres: campo(f, 'nom_estudiante'),
      Correo: campo(f, 'email'),
      Teléfono: campo(f, 'tel_cel_estudiante'),
      Nota: f._nota || campo(f, 'cod_nota_letra'),
    }))
    try {
      await descargarExcel(rows, `nomina-${modulo}-${seccion}.xlsx`, 'Nómina')
    } catch {
      setError('No se pudo generar la nómina en Excel.')
    }
  }

  return (
    <div className="fade-in">
      <div className="page-head">
        <h1>Carga de notas</h1>
        <p>Registro de calificaciones por módulo y sección.</p>
      </div>

      <Card style={{ marginBottom: '1.4rem' }}>
        <div className="card-body">
          <div className="form-grid">
            <Field label="Estado">
              <Select value={estado} onChange={(e) => cambiarEstado(e.target.value)}>
                <option value="">Seleccione…</option>
                {estadosConAula.map((e) => (
                  <option key={e.codigo} value={e.codigo}>
                    {e.nombre}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Municipio">
              <Select
                value={municipio}
                onChange={(e) => cambiarMunicipio(e.target.value)}
                disabled={!estado}
              >
                <option value="">Seleccione…</option>
                {municipiosConSede.map((m) => (
                  <option key={m.codigo} value={m.codigo}>
                    {m.nombre}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Aula taller">
              <Select
                value={sede}
                onChange={(e) => cambiarAula(e.target.value)}
                disabled={!municipio}
              >
                <option value="">Seleccione…</option>
                {aulasDelMunicipio.map((a) => (
                  <option key={a.codigo} value={String(a.codigo)}>
                    {a.nom}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Período">
              <Select value={periodo} onChange={(e) => cambiarPeriodo(e.target.value)}>
                <option value="">Seleccione…</option>
                {periodos.map((p, i) => {
                  const abierto = campo(p, 'cod_condicion') === '01'
                  return (
                    <option key={i} value={campo(p, 'cod_per_academico')}>
                      {campo(p, 'per_academicopnf')}
                      {abierto ? ' (abierto)' : ' (cerrado)'}
                    </option>
                  )
                })}
              </Select>
            </Field>
            <Field label="Módulo / Unidad curricular" span2>
              <Select
                value={materiaCodigo}
                onChange={(e) => cambiarMateria(e.target.value)}
                disabled={!periodo}
              >
                <option value="">Seleccione…</option>
                {materias.map((m, i) => (
                  <option key={i} value={campo(m, 'codigo')}>
                    {campo(m, 'codigo_uni_curricularpnf')} {campo(m, 'nombre')}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Sección">
              <Select
                value={seccion}
                onChange={(e) => cambiarSeccion(e.target.value)}
                disabled={!materiaCodigo}
              >
                <option value="">Seleccione…</option>
                {secciones.map((s, i) => (
                  <option key={i} value={campo(s, 'num_sec_plnanificacionpnf')}>
                    {campo(s, 'num_sec_plnanificacionpnf')}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </div>
      </Card>

      {error && (
        <div
          className="info-banner"
          style={{ marginBottom: '1.4rem', color: 'var(--destructive)' }}
        >
          <Icon name="info" size={18} />
          {error}
        </div>
      )}
      {aviso && (
        <div className="info-banner" style={{ marginBottom: '1.4rem' }}>
          <Icon name="check" size={18} />
          {aviso}
        </div>
      )}

      <div className="stat-row" style={{ marginBottom: '1.4rem' }}>
        <div className="stat">
          <div className="label">Estudiantes</div>
          <div className="value">{filas.length}</div>
        </div>
        <div className="stat">
          <div className="label">Promedio sección</div>
          <div className="value">{stats.prom}</div>
        </div>
        <div className="stat">
          <div className="label">Aprobados</div>
          <div className="value">
            {stats.aprob}
            <small> / {filas.length}</small>
          </div>
        </div>
        <div className="stat">
          <div className="label">Escala</div>
          <div className="value" style={{ fontSize: '1.15rem' }}>
            0 – 20 pts
          </div>
        </div>
      </div>

      <Card>
        <CardHead
          title="Acta de calificaciones"
          desc={
            materiaSel
              ? `${campo(materiaSel, 'codigo_uni_curricularpnf')} ${campo(materiaSel, 'nombre')}${seccion ? ` · Sección ${seccion}` : ''}`
              : 'Seleccione sede, período, módulo y sección para cargar la lista.'
          }
          right={
            <Btn
              variant="outline"
              size="sm"
              icon="download"
              onClick={() => void descargarNomina()}
              disabled={cargando || filas.length === 0}
            >
              Descargar nómina (Excel)
            </Btn>
          }
        />
        <div className="table-wrap" style={{ border: 'none', borderRadius: 0 }}>
          <table className="tbl">
            <thead>
              <tr>
                <th style={{ width: 48 }}>Nº</th>
                <th>Estudiante</th>
                <th>Correo</th>
                <th>Teléfono</th>
                <th style={{ width: 90 }} className="num">
                  Nota
                </th>
              </tr>
            </thead>
            <tbody>
              {filas.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="muted"
                    style={{ textAlign: 'center', padding: '1.5rem' }}
                  >
                    {cargando ? 'Cargando…' : 'Sin estudiantes para mostrar.'}
                  </td>
                </tr>
              ) : (
                filas.map((e, i) => {
                  const n = Number(e._nota)
                  const ro = bloqueada(campo(e, 'obs_notas'))
                  return (
                    <tr key={campo(e, 'cod_inscripcion') || i}>
                      <td className="num muted">{i + 1}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>
                          {campo(e, 'nom_estudiante')} {campo(e, 'ape_estudiante')}
                        </div>
                        <div className="muted num" style={{ fontSize: '0.76rem' }}>
                          C.I. {campo(e, 'cedula_estudiante')}
                          {campo(e, 'obs_notas') ? ` · ${campo(e, 'obs_notas')}` : ''}
                        </div>
                      </td>
                      <td className="muted">{campo(e, 'email')}</td>
                      <td className="muted num">{campo(e, 'tel_cel_estudiante')}</td>
                      <td>
                        <input
                          className="grade-input"
                          value={e._nota}
                          maxLength={2}
                          disabled={ro}
                          onChange={(ev) => setNota(i, ev.target.value)}
                          style={
                            n > 0 && n < 10
                              ? { color: 'var(--destructive)', borderColor: 'var(--destructive)' }
                              : {}
                          }
                        />
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="card-foot">
          <span className="left">
            <Icon name="info" size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            Las notas menores a 10 se marcan en rojo. Recuerda guardar antes de salir.
          </span>
          <div className="grow" />
          <Btn variant="ghost">Cancelar</Btn>
          <Btn
            variant="primary"
            icon="check"
            onClick={guardar}
            disabled={cargando || filas.length === 0}
          >
            Guardar notas
          </Btn>
        </div>
      </Card>
    </div>
  )
}
