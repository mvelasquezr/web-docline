import { useEffect, useMemo, useState } from 'react'
import { Card, CardHead, Btn, Field, Input } from '@/components/docline-ui'
import { Icon } from '@/components/Icon'
import {
  getSeccionesDocente,
  getEstudiantes,
  guardarNotas,
  generarReporte,
  getPermisoPeriodo,
  campo,
  type RegistroSice,
  type ReporteTipo,
} from '@/lib/notas'
import { descargarBase64 } from '@/lib/descargas'

/** Reportes del docente por sección (botones del acta). */
const REPORTES: Array<{ tipo: ReporteTipo; label: string; icon: string }> = [
  { tipo: 'acta', label: 'Acta (PDF)', icon: 'fileText' },
  { tipo: 'nomina_pdf', label: 'Nómina (PDF)', icon: 'fileText' },
  { tipo: 'nomina_excel', label: 'Nómina (Excel)', icon: 'download' },
  { tipo: 'cortes', label: 'Cortes eval. (Excel)', icon: 'download' },
]

/** Una nota válida: 1–20 (1 o 2 dígitos) o las letras A/R. */
function notaValida(nota: string): boolean {
  const v = nota.toUpperCase().trim()
  if (v === 'A' || v === 'R') return true
  return /^\d{1,2}$/.test(v) && Number(v) >= 1 && Number(v) <= 20
}

const SEDE_DEFECTO = '1'
const STEP = 10

interface Fila extends RegistroSice {
  _nota: string
}

/** ¿La fila es de solo lectura? (convalidación / equivalencia / retiro). */
function bloqueada(obs: string): boolean {
  const o = obs.toUpperCase()
  return /CONVALIDACION|EQUIVALENCIA|TRANSFERENCIA|ACREDITABLE|RETIRO/.test(o)
}

/** Clave de una sección (para resaltar la fila seleccionada). */
function claveSeccion(r: RegistroSice): string {
  return `${campo(r, 'cod_per_academico')}-${campo(r, 'cod_uni_cirricularpnf')}-${campo(r, 'seccion')}`
}

export function Notas() {
  // Listado de secciones (paginado + buscador server-side)
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [secciones, setSecciones] = useState<RegistroSice[]>([])
  const [cargandoSecc, setCargandoSecc] = useState(false)

  // Sección seleccionada (contexto para el acta)
  const [sel, setSel] = useState<RegistroSice | null>(null)
  const [periodo, setPeriodo] = useState('')
  const [periodoTxt, setPeriodoTxt] = useState('')
  const [modulo, setModulo] = useState('')
  const [seccion, setSeccion] = useState('')
  const [sede, setSede] = useState(SEDE_DEFECTO)

  // Acta de calificaciones
  const [filas, setFilas] = useState<Fila[]>([])
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [puedeCargar, setPuedeCargar] = useState(true) // cierre de periodos
  const [repCargando, setRepCargando] = useState<ReporteTipo | null>(null)

  const paginas = Math.max(1, Math.ceil(total / STEP))
  const selKey = sel ? claveSeccion(sel) : ''

  // Carga del listado de secciones (debounce sobre q; reacciona a page).
  useEffect(() => {
    let vivo = true
    const t = setTimeout(() => {
      setCargandoSecc(true)
      getSeccionesDocente({ sede: SEDE_DEFECTO, q, page, step: STEP })
        .then((r) => {
          if (!vivo) return
          setSecciones(r.data)
          setTotal(r.total)
        })
        .catch(() => vivo && setError('No se pudieron cargar las secciones.'))
        .finally(() => vivo && setCargandoSecc(false))
    }, 300)
    return () => {
      vivo = false
      clearTimeout(t)
    }
  }, [q, page])

  function buscar(v: string) {
    setQ(v)
    setPage(1)
  }

  function seleccionar(row: RegistroSice) {
    const per = campo(row, 'cod_per_academico')
    const mod = campo(row, 'cod_uni_cirricularpnf')
    const sec = campo(row, 'seccion')
    const sd = campo(row, 'cod_sede') || SEDE_DEFECTO
    setSel(row)
    setPeriodo(per)
    setPeriodoTxt(campo(row, 'periodo'))
    setModulo(mod)
    setSeccion(sec)
    setSede(sd)
    setFilas([])
    setAviso('')
    setError('')
    setPuedeCargar(true)
    setCargando(true)
    getEstudiantes({ periodo: per, modulo: mod, seccion: sec, sede: sd })
      .then((rows) => setFilas(rows.map((r) => ({ ...r, _nota: campo(r, 'cod_nota_letra') }))))
      .catch(() => setError('No se pudieron cargar los estudiantes.'))
      .finally(() => setCargando(false))
    // Cierre de periodos: si el periodo está cerrado, la carga queda deshabilitada.
    getPermisoPeriodo({ sede: sd, periodotxt: campo(row, 'periodo'), modulo: mod })
      .then(setPuedeCargar)
      .catch(() => setPuedeCargar(true))
  }

  function setNota(i: number, v: string) {
    if (!puedeCargar) return
    let val = v.toUpperCase().trim()
    if (val !== 'A' && val !== 'R') {
      val = val.replace(/[^0-9]/g, '').slice(0, 2)
      if (val !== '' && Number(val) > 20) val = val.slice(0, 1) // evita superar 20
    }
    const n = [...filas]
    n[i] = { ...n[i], _nota: val }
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
    if (!puedeCargar) {
      setError('El período está cerrado: no se admiten cambios de notas.')
      return
    }
    // valores = "cod_inscripcion,NN;…": notas válidas (01–20 o A/R) de filas editables.
    const pares = filas
      .filter((f) => !bloqueada(campo(f, 'obs_notas')) && notaValida(f._nota))
      .map((f) => {
        const nota = f._nota.toUpperCase().trim()
        return `${campo(f, 'cod_inscripcion')},${/^\d{1,2}$/.test(nota) ? nota.padStart(2, '0') : nota}`
      })
    if (pares.length === 0) {
      setError('No hay notas válidas para guardar (use 01–20, A o R).')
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

  async function descargarReporte(tipo: ReporteTipo) {
    if (!sel) return
    setError('')
    setRepCargando(tipo)
    try {
      const r = await generarReporte({
        tipo,
        periodo,
        periodotxt: periodoTxt,
        modulo,
        seccion,
        sede,
      })
      if (!r.base64) {
        setError('No se pudo generar el reporte.')
        return
      }
      descargarBase64(r.base64, r.filename, r.mime)
    } catch {
      setError('No se pudo generar el reporte.')
    } finally {
      setRepCargando(null)
    }
  }

  return (
    <div className="fade-in">
      <div className="page-head">
        <h1>Carga de notas</h1>
        <p>Busca y selecciona una de tus secciones para cargar el acta.</p>
      </div>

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

      {/* ---- Listado de secciones del docente (paginado + buscador) ---- */}
      <Card style={{ marginBottom: '1.4rem' }}>
        <CardHead
          title="Mis secciones"
          desc="Haz click en una sección para cargar su acta."
          right={
            <span className="muted" style={{ fontSize: '0.8rem' }}>
              {total} {total === 1 ? 'sección' : 'secciones'}
            </span>
          }
        />
        <div className="card-body">
          <Field label="Buscar" hint="Período, código, materia o sección.">
            <Input
              placeholder="Ej.: redes, INRAC413, sección 1…"
              value={q}
              onChange={(e) => buscar(e.target.value)}
            />
          </Field>
        </div>
        <div className="table-wrap" style={{ border: 'none', borderRadius: 0 }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>Período</th>
                <th>Código</th>
                <th>Materia</th>
                <th className="num">Sección</th>
                <th className="num">Estudiantes</th>
              </tr>
            </thead>
            <tbody>
              {secciones.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="muted"
                    style={{ textAlign: 'center', padding: '1.5rem' }}
                  >
                    {cargandoSecc ? 'Cargando…' : 'No se encontraron secciones.'}
                  </td>
                </tr>
              ) : (
                secciones.map((s) => {
                  const activa = claveSeccion(s) === selKey
                  return (
                    <tr
                      key={claveSeccion(s)}
                      onClick={() => seleccionar(s)}
                      style={{
                        cursor: 'pointer',
                        background: activa ? 'var(--accent)' : undefined,
                      }}
                    >
                      <td className="num muted">{campo(s, 'periodo')}</td>
                      <td className="codecell">{campo(s, 'codigo_materia')}</td>
                      <td style={{ fontWeight: 500 }}>{campo(s, 'materia')}</td>
                      <td className="num">{campo(s, 'seccion')}</td>
                      <td className="num muted">{campo(s, 'num_estudiantes')}</td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="card-foot">
          <span className="left muted">
            Página {page} de {paginas}
          </span>
          <div className="grow" />
          <Btn
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1 || cargandoSecc}
          >
            Anterior
          </Btn>
          <Btn
            variant="outline"
            size="sm"
            icon="chevronRight"
            onClick={() => setPage((p) => Math.min(paginas, p + 1))}
            disabled={page >= paginas || cargandoSecc}
          >
            Siguiente
          </Btn>
        </div>
      </Card>

      {/* ---- Stats ---- */}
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

      {/* ---- Acta de calificaciones ---- */}
      <Card>
        <CardHead
          title="Acta de calificaciones"
          desc={
            sel
              ? `${campo(sel, 'codigo_materia')} ${campo(sel, 'materia')} · Sección ${seccion}`
              : 'Selecciona una sección de la lista para cargar el acta.'
          }
          right={
            <div
              style={{
                display: 'flex',
                gap: '0.4rem',
                flexWrap: 'wrap',
                justifyContent: 'flex-end',
              }}
            >
              {REPORTES.map((r) => (
                <Btn
                  key={r.tipo}
                  variant="outline"
                  size="sm"
                  icon={r.icon}
                  onClick={() => void descargarReporte(r.tipo)}
                  disabled={!sel || repCargando !== null}
                >
                  {repCargando === r.tipo ? 'Generando…' : r.label}
                </Btn>
              ))}
            </div>
          }
        />
        {sel && !puedeCargar && (
          <div className="card-body" style={{ paddingBottom: 0 }}>
            <div className="info-banner" style={{ color: 'var(--destructive)' }}>
              <Icon name="info" size={18} />
              Período cerrado para carga de notas: puedes generar reportes, pero no editar ni
              guardar calificaciones.
            </div>
          </div>
        )}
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
                          disabled={ro || !puedeCargar}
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
            Notas válidas: 01–20, o las letras A/R. Las menores a 10 se marcan en rojo.
          </span>
          <div className="grow" />
          <Btn
            variant="primary"
            icon="check"
            onClick={guardar}
            disabled={cargando || filas.length === 0 || !puedeCargar}
          >
            Guardar notas
          </Btn>
        </div>
      </Card>
    </div>
  )
}
