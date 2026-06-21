import { useEffect, useState } from 'react'
import { Card, CardHead, Btn, Badge } from '@/components/docline-ui'
import { Icon } from '@/components/Icon'
import { api } from '@/lib/api'
import { descargarPdfBase64 } from '@/lib/descargas'
import { mensajeDeError } from '@/lib/parseError'
import { getFotoDataUrl } from '@/lib/perfil'
import type { CuentaDTO, CarnetResponse } from '@/lib/types'

interface Rol {
  tipo: string
  estado: string
  departamento: string | null
}

function iconoRol(tipo: string): string {
  const t = tipo.toLowerCase()
  if (t.includes('estudiante') || t.includes('graduado')) return 'graduation'
  if (t.includes('docente')) return 'bookOpen'
  return 'briefcase'
}

/** Inicio: datos de identidad + roles (estado/tipo/departamento) + carnet institucional. */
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
  const [fotoLista, setFotoLista] = useState(false) // ¿ya resolvimos si hay foto?

  useEffect(() => {
    let vivo = true
    void getFotoDataUrl().then((url) => {
      if (vivo) {
        setFoto(url)
        setFotoLista(true)
      }
    })
    return () => {
      vivo = false
    }
  }, [])

  // Sin foto no se puede generar el carnet (un carnet sin foto no es válido).
  const sinFoto = fotoLista && !foto

  const nombre = `${cuenta?.nombres ?? ''} ${cuenta?.apellidos ?? ''}`.trim()
  const primerNombre = (cuenta?.nombres ?? '').split(' ')[0] || 'usuario'
  const correo = cuenta?.correo ?? cuenta?.email

  // Roles reales (un elemento por rol que compone el tipo combinado).
  const tipos = cuenta?.type_str ?? []
  const estados = cuenta?.status_str ?? []
  const deptos = cuenta?.adicional ?? []
  let roles: Rol[] = tipos.map((tipo, i) => ({
    tipo,
    estado: estados[i] ?? '',
    departamento: deptos[i] ?? null,
  }))
  if (roles.length === 0) {
    if (cuenta?.es_estudiante)
      roles.push({ tipo: 'Estudiante', estado: 'Activo', departamento: null })
    if (cuenta?.es_graduado) roles.push({ tipo: 'Graduado', estado: 'Activo', departamento: null })
    if (cuenta?.es_docente) roles.push({ tipo: 'Docente', estado: 'Activo', departamento: null })
    if (roles.length === 0) roles = [{ tipo: 'Personal', estado: 'Activo', departamento: null }]
  }

  async function generarCarnet() {
    setError('')
    if (!foto) {
      setError('Debes subir tu foto antes de generar el carnet.')
      return
    }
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
        className="home-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '1.4rem',
          alignItems: 'start',
        }}
      >
        {/* ---- Datos ---- */}
        <Card>
          <CardHead
            title="Datos"
            desc="Tu identidad registrada en el sistema."
            right={
              <Btn
                variant="primary"
                icon="idCard"
                onClick={generarCarnet}
                disabled={generando || !foto}
              >
                {generando ? 'Generando…' : 'Generar carnet'}
              </Btn>
            }
          />
          <div
            className="card-body"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.7rem',
            }}
          >
            <div
              style={{
                width: 150,
                height: 172,
                borderRadius: 18,
                overflow: 'hidden',
                background: 'var(--accent)',
                color: 'var(--accent-foreground)',
                display: 'grid',
                placeItems: 'center',
                border: '1px solid var(--border)',
                boxShadow: 'var(--shadow-xs)',
              }}
            >
              {foto ? (
                <img
                  src={foto}
                  alt=""
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <Icon name="user" size={56} />
              )}
            </div>

            <button
              type="button"
              onClick={() => onNav('foto')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--primary)',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '0.84rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.2rem',
              }}
            >
              <Icon name="image" size={15} /> Cambiar foto
            </button>

            {sinFoto && (
              <span
                style={{
                  fontSize: '0.78rem',
                  color: 'var(--destructive)',
                  textAlign: 'center',
                  maxWidth: 220,
                }}
              >
                Sube tu foto para poder generar el carnet.
              </span>
            )}

            <div
              style={{
                width: '100%',
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
                marginTop: '0.5rem',
              }}
            >
              <DatoGrande etiqueta="Nombre" valor={nombre || '—'} />
              <DatoGrande
                etiqueta="Cédula"
                valor={cuenta?.cedula ? `V-${cuenta.cedula}` : '—'}
                mono
              />
              <DatoGrande etiqueta="Correo electrónico" valor={correo || '—'} />
            </div>
          </div>
        </Card>

        {/* ---- Mis roles ---- */}
        <Card>
          <CardHead title="Mis roles" desc="Vínculos activos con la institución." />
          <div
            className="card-body"
            style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}
          >
            {roles.map((r, i) => {
              const activo = r.estado.toLowerCase() === 'activo'
              return (
                <div
                  key={`${r.tipo}-${i}`}
                  style={{
                    display: 'flex',
                    gap: '0.85rem',
                    alignItems: 'flex-start',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius)',
                    padding: '0.9rem',
                    background: 'var(--card)',
                  }}
                >
                  <div
                    className="dc-icon"
                    style={{ background: 'var(--accent)', color: 'var(--accent-foreground)' }}
                  >
                    <Icon name={iconoRol(r.tipo)} size={18} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                      }}
                    >
                      <b style={{ fontSize: '0.95rem' }}>{r.tipo}</b>
                      <Badge variant={activo ? 'success' : 'muted'} dot>
                        {r.estado || 'Sin estado'}
                      </Badge>
                    </div>
                    <div style={{ marginTop: '0.35rem', fontSize: '0.78rem' }}>
                      <span className="muted">Departamento: </span>
                      <span style={{ fontWeight: 500 }}>{r.departamento || 'No aplica'}</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      </div>
    </div>
  )
}

function DatoGrande({
  etiqueta,
  valor,
  mono,
}: {
  etiqueta: string
  valor: string
  mono?: boolean
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
      <span
        style={{
          fontSize: '0.72rem',
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          color: 'var(--muted-foreground)',
        }}
      >
        {etiqueta}
      </span>
      <span
        style={{
          fontSize: '1.05rem',
          fontWeight: 600,
          wordBreak: 'break-word',
          fontVariantNumeric: mono ? 'tabular-nums' : undefined,
          fontFamily: mono ? 'ui-monospace, monospace' : undefined,
        }}
      >
        {valor}
      </span>
    </div>
  )
}
