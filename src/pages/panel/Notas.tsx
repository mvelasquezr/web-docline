import { useEffect, useMemo, useState } from 'react'
import { Card, CardHead, Btn, Field, Select } from '@/components/docline-ui'
import { Icon } from '@/components/Icon'
import {
  getPeriodos,
  getMaterias,
  getEstudiantes,
  guardarNotas,
  campo,
  type RegistroSice,
} from '@/lib/notas'

/** Sedes PNF (cod_sede → nombre). El docente elige la sede de su carga. */
const SEDES: Array<{ value: string; label: string }> = [
  { value: '1', label: 'Cumaná' },
  { value: '2', label: 'Cariaco' },
  { value: '3', label: 'Cumanacoa' },
  { value: '4', label: 'Araya' },
]

interface Fila extends RegistroSice {
  _nota: string
}

export function Notas() {
  const [sede, setSede] = useState('1')
  const [periodos, setPeriodos] = useState<RegistroSice[]>([])
  const [periodo, setPeriodo] = useState('')
  const [materias, setMaterias] = useState<RegistroSice[]>([])
  const [materiaIdx, setMateriaIdx] = useState('')
  const [filas, setFilas] = useState<Fila[]>([])
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')

  // Período → cod_periodo / periodo / valor
  const periodoVal = (p: RegistroSice) => campo(p, 'cod_periodo', 'periodo', 'codigo', 'valor')
  const periodoLabel = (p: RegistroSice) =>
    campo(p, 'nombre', 'descripcion', 'des_periodo') || periodoVal(p)
  // Materia → módulo y sección (los nombres legacy varían; se buscan candidatos).
  const matModulo = (m: RegistroSice) =>
    campo(m, 'cod_modulo', 'modulo', 'cod_materia', 'cod_unidad')
  const matSeccion = (m: RegistroSice) => campo(m, 'cod_seccion', 'seccion', 'cod_sec')
  const matLabel = (m: RegistroSice) =>
    [
      campo(m, 'cod_modulo', 'modulo', 'cod_materia'),
      campo(m, 'nombre', 'descripcion', 'des_materia', 'materia'),
    ]
      .filter(Boolean)
      .join(' · ') + (matSeccion(m) ? ` (Secc. ${matSeccion(m)})` : '')

  const materiaSel = materiaIdx !== '' ? materias[Number(materiaIdx)] : undefined

  // Carga inicial de períodos para la sede por defecto (solo fetch; el resto del
  // flujo se dispara desde los onChange para no llamar setState dentro del efecto).
  useEffect(() => {
    getPeriodos(sede)
      .then(setPeriodos)
      .catch(() => setError('No se pudieron cargar los períodos.'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function cambiarSede(v: string) {
    setSede(v)
    setPeriodos([])
    setPeriodo('')
    setMaterias([])
    setMateriaIdx('')
    setFilas([])
    setError('')
    if (v)
      getPeriodos(v)
        .then(setPeriodos)
        .catch(() => setError('No se pudieron cargar los períodos.'))
  }

  function cambiarPeriodo(v: string) {
    setPeriodo(v)
    setMaterias([])
    setMateriaIdx('')
    setFilas([])
    if (v)
      getMaterias(v)
        .then(setMaterias)
        .catch(() => setError('No se pudieron cargar las materias.'))
  }

  function cambiarMateria(idx: string) {
    setMateriaIdx(idx)
    setFilas([])
    setAviso('')
    const m = idx !== '' ? materias[Number(idx)] : undefined
    if (!m) return
    setCargando(true)
    getEstudiantes(matModulo(m), matSeccion(m), periodo)
      .then((rows) =>
        setFilas(rows.map((r) => ({ ...r, _nota: campo(r, 'nota', 'nota_definitiva') })))
      )
      .catch(() => setError('No se pudieron cargar los estudiantes.'))
      .finally(() => setCargando(false))
  }

  const setNota = (i: number, v: string) => {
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
    if (!materiaSel) return
    setError('')
    setAviso('')
    setCargando(true)
    try {
      await guardarNotas({
        periodo,
        seccion: matSeccion(materiaSel),
        modulo: matModulo(materiaSel),
        notas: filas.map((f) => ({
          cedula: campo(f, 'cedula', 'cedula_estudiante', 'ci'),
          nota: f._nota,
        })),
      })
      setAviso('Notas guardadas correctamente.')
    } catch {
      setError('No se pudieron guardar las notas.')
    } finally {
      setCargando(false)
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
            <Field label="Sede">
              <Select value={sede} onChange={(e) => cambiarSede(e.target.value)}>
                {SEDES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Período">
              <Select value={periodo} onChange={(e) => cambiarPeriodo(e.target.value)}>
                <option value="">Seleccione…</option>
                {periodos.map((p, i) => (
                  <option key={i} value={periodoVal(p)}>
                    {periodoLabel(p)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Módulo / Unidad curricular · Sección" span2>
              <Select
                value={materiaIdx}
                onChange={(e) => cambiarMateria(e.target.value)}
                disabled={!periodo}
              >
                <option value="">Seleccione…</option>
                {materias.map((m, i) => (
                  <option key={i} value={i}>
                    {matLabel(m)}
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
              ? matLabel(materiaSel)
              : 'Seleccione sede, período y módulo para cargar la lista.'
          }
          right={
            <Btn variant="outline" size="sm" icon="printer">
              Imprimir acta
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
                  return (
                    <tr key={campo(e, 'cedula', 'cedula_estudiante', 'ci') || i}>
                      <td className="num muted">{i + 1}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>
                          {campo(e, 'nombre', 'nombres', 'nom_estudiante')}{' '}
                          {campo(e, 'apellido', 'apellidos', 'ape_estudiante')}
                        </div>
                        <div className="muted num" style={{ fontSize: '0.76rem' }}>
                          C.I. {campo(e, 'cedula', 'cedula_estudiante', 'ci')}
                        </div>
                      </td>
                      <td className="muted">{campo(e, 'correo', 'email')}</td>
                      <td className="muted num">
                        {campo(e, 'tlf', 'telefono', 'tel_cel_estudiante')}
                      </td>
                      <td>
                        <input
                          className="grade-input"
                          value={e._nota}
                          maxLength={2}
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
