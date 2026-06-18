import { useEffect, useState } from 'react'
import { Card, CardHead, Badge, InfoBanner } from '@/components/docline-ui'
import { Icon } from '@/components/Icon'
import { getInscripcion, type AsignaturaInscrita } from '@/lib/inscripcion'
import { mensajeDeError } from '@/lib/parseError'

function Info({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <div className="stat">
      <div className="label" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
        <Icon name={icon} size={13} /> {label}
      </div>
      <div className="value" style={{ fontSize: '1.15rem', marginTop: '0.3rem' }}>
        {value}
      </div>
    </div>
  )
}

/**
 * Inscripción: consulta las unidades curriculares inscritas del estudiante en el
 * período abierto (GET /inscripcion → apiv2 PersonService::inscripcionEstudiante).
 * Cuando no hay período de inscripción abierto, SICE devuelve vacío.
 */
export function Inscripcion() {
  const [filas, setFilas] = useState<AsignaturaInscrita[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let vivo = true
    getInscripcion()
      .then((f) => vivo && setFilas(f))
      .catch((e) => vivo && setError(mensajeDeError(e, 'No se pudo consultar la inscripción.')))
      .finally(() => vivo && setCargando(false))
    return () => {
      vivo = false
    }
  }, [])

  const total = filas.length
  const uc = filas.reduce((t, a) => t + Number(a.uni_cre_curricularpnf ?? 0), 0)
  const primera = filas[0]
  const trayecto = primera?.cod_trayectopnf
  const trimestre = primera?.cod_trimestrepnf
  const promedio = primera?.promedio

  return (
    <div className="fade-in">
      <div className="page-head">
        <h1>Inscripción de asignaturas</h1>
        <p>Unidades curriculares inscritas en el período académico activo.</p>
      </div>

      <div className="stat-row" style={{ marginBottom: '1.4rem' }}>
        <Info label="Materias" value={String(total)} icon="bookOpen" />
        <Info label="Unidades de crédito" value={String(uc)} icon="award" />
        <Info
          label="Trayecto · Trimestre"
          value={trayecto != null ? `${trayecto} · ${trimestre ?? '—'}` : '—'}
          icon="calendar"
        />
        <div
          className="stat"
          style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}
        >
          <div className="label">Estado</div>
          <div style={{ marginTop: '0.35rem' }}>
            <Badge variant={total > 0 ? 'success' : 'muted'} dot>
              {total > 0 ? 'Inscrito' : 'Sin inscripción'}
            </Badge>
          </div>
        </div>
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

      {!error && !cargando && total === 0 && (
        <InfoBanner icon="info">
          No tienes asignaturas inscritas o no hay un período de inscripción abierto en este
          momento.
        </InfoBanner>
      )}

      <Card style={{ marginTop: error || total === 0 ? '1.4rem' : 0 }}>
        <CardHead
          title="Asignaturas inscritas"
          desc="Carga académica confirmada para el período."
          right={promedio != null ? <Badge variant="muted">Promedio: {promedio}</Badge> : undefined}
        />
        <div className="table-wrap" style={{ border: 'none', borderRadius: 0 }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>Código</th>
                <th>Asignatura</th>
                <th>Sección</th>
                <th className="num">UC</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan={4}>
                    <div className="empty">
                      <Icon name="clock" size={28} />
                      <div>Cargando…</div>
                    </div>
                  </td>
                </tr>
              ) : total === 0 ? (
                <tr>
                  <td colSpan={4}>
                    <div className="empty">
                      <Icon name="clipboard" size={30} />
                      <div>Aún no tienes asignaturas inscritas.</div>
                    </div>
                  </td>
                </tr>
              ) : (
                filas.map((a, i) => (
                  <tr key={a.cod_uni_cirricularpnf ?? i}>
                    <td className="codecell">{a.codigo_uni_curricularpnf ?? '—'}</td>
                    <td style={{ fontWeight: 500 }}>{a.descripcion_materia ?? '—'}</td>
                    <td>
                      <Badge variant="outline">{a.seccion ?? '—'}</Badge>
                    </td>
                    <td className="num">{a.uni_cre_curricularpnf ?? '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
