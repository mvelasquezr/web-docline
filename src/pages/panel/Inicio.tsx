import { useEffect, useState } from 'react'
import { Card, CardHead, Btn, Badge } from '@/components/docline-ui'
import { Icon } from '@/components/Icon'
import { api } from '@/lib/api'
import { descargarPdfBase64 } from '@/lib/descargas'
import { mensajeDeError } from '@/lib/parseError'
import { getFotoDataUrl } from '@/lib/perfil'
import type { CuentaDTO, CarnetResponse } from '@/lib/types'

function DataRow({ k, v, mono, full }: { k: string; v?: string; mono?: boolean; full?: boolean }) {
  return (
    <div className={'data-row' + (full ? ' full' : '')}>
      <span className="k">{k}</span>
      <span className={'v' + (mono ? ' mono' : '')}>{v || '—'}</span>
    </div>
  )
}

/** Inicio: identidad registrada + roles + generación del carnet institucional (PDF real). */
export function Inicio({
  cuenta,
  onNav,
}: {
  cuenta?: CuentaDTO | null
  onNav: (id: string) => void
}) {
  const [generando, setGenerando] = useState(false)
  const [error, setError] = useState('')
  const [foto, setFoto] = useState<string | null>(null)

  useEffect(() => {
    let vivo = true
    void getFotoDataUrl().then((url) => {
      if (vivo) setFoto(url)
    })
    return () => {
      vivo = false
    }
  }, [])

  const nombre = `${cuenta?.nombres ?? ''} ${cuenta?.apellidos ?? ''}`.trim()
  const primerNombre = (cuenta?.nombres ?? '').split(' ')[0] || 'usuario'
  const esEstudiante = cuenta?.es_estudiante ?? false
  const esDocente = cuenta?.es_docente ?? false
  const correo = cuenta?.correo ?? cuenta?.email

  const roles: { tipo: string; detalle: string }[] = []
  if (esEstudiante) roles.push({ tipo: 'Estudiante', detalle: 'Programa de formación' })
  if (esDocente) roles.push({ tipo: 'Docente', detalle: 'Personal académico' })
  if (roles.length === 0) roles.push({ tipo: 'Personal', detalle: 'Personal administrativo' })

  async function generarCarnet() {
    setError('')
    setGenerando(true)
    try {
      const { data } = await api.post<CarnetResponse>('/constancias/carnet', {})
      if (data.pdf_base64) descargarPdfBase64(data.pdf_base64, `carnet-${cuenta?.cedula ?? ''}.pdf`)
    } catch (e) {
      setError(mensajeDeError(e, 'No se pudo generar el carnet.'))
    } finally {
      setGenerando(false)
    }
  }

  return (
    <div className="fade-in">
      <div className="page-head">
        <h1 className="welcome">Hola, {primerNombre} 👋</h1>
        <p>Este es tu panel personal en DocLine. Consulta tus datos registrados en el sistema.</p>
      </div>

      <Card style={{ marginBottom: '1.4rem' }}>
        <div className="card-body" style={{ display: 'flex', alignItems: 'center', gap: '1.1rem' }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              overflow: 'hidden',
              background: 'var(--accent)',
              color: 'var(--accent-foreground)',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            {foto ? (
              <img
                src={foto}
                alt=""
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <Icon name="user" size={28} />
            )}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>{nombre || correo}</div>
            <div className="muted num" style={{ fontSize: '0.8rem' }}>
              C.I. {cuenta?.cedula}
            </div>
          </div>
          <div className="grow" style={{ flex: 1 }} />
          <Btn variant="outline" icon="image" onClick={() => onNav('foto')}>
            Cambiar foto
          </Btn>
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

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.6fr 1fr',
          gap: '1.4rem',
          alignItems: 'start',
        }}
        className="home-grid"
      >
        <Card>
          <CardHead
            title="Datos básicos"
            desc="Información de identidad registrada en el sistema."
            right={
              <Btn variant="primary" icon="idCard" onClick={generarCarnet} disabled={generando}>
                {generando ? 'Generando…' : 'Generar carnet'}
              </Btn>
            }
          />
          <div className="card-body" style={{ paddingTop: '0.4rem', paddingBottom: '0.4rem' }}>
            <div className="data-list">
              <DataRow k="Cédula" v={cuenta?.cedula ? `V-${cuenta.cedula}` : undefined} mono />
              <DataRow k="Nombres" v={cuenta?.nombres} />
              <DataRow k="Apellidos" v={cuenta?.apellidos} />
              <DataRow k="Correo electrónico" v={correo} full />
            </div>
          </div>
        </Card>

        <Card>
          <CardHead title="Mis roles" desc="Vínculos activos con la institución." />
          <div
            className="card-body"
            style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}
          >
            {roles.map((r) => (
              <div
                key={r.tipo}
                style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}
              >
                <div
                  className="dc-icon"
                  style={{ background: 'var(--accent)', color: 'var(--accent-foreground)' }}
                >
                  <Icon name={r.tipo === 'Estudiante' ? 'graduation' : 'briefcase'} size={17} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{r.tipo}</div>
                  <div className="muted" style={{ fontSize: '0.78rem' }}>
                    {r.detalle}
                  </div>
                </div>
              </div>
            ))}
            <div
              style={{
                borderTop: '1px solid var(--border)',
                paddingTop: '0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <Badge variant="success" dot>
                Activo
              </Badge>
              <span className="muted" style={{ fontSize: '0.78rem' }}>
                Sede Cumaná
              </span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
