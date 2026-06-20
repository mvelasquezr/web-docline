import { useEffect, useMemo, useState } from 'react'
import { Card, CardHead, Btn, Field, Input } from '@/components/docline-ui'
import { Icon } from '@/components/Icon'
import {
  getSeccionesDocente,
  getEstudiantes,
  guardarNotas,
  campo,
  type RegistroSice,
} from '@/lib/notas'
import { descargarExcel } from '@/lib/excel'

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
    setCargando(true)
    getEstudiantes({ periodo: per, modulo: mod, seccion: sec, sede: sd })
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
