import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { api } from '@/lib/api'
import { Icon } from '@/components/Icon'

interface CarnetData {
  firstnames: string
  lastnames: string
  type_str: string[]
  additional: string[]
  customcode: string
  profile_image_url: string | null
  home: number
}

export function CarnetPublico() {
  const { customcode } = useParams<{ customcode: string }>()
  const navigate = useNavigate()
  const [data, setData] = useState<CarnetData | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    if (!customcode) return
    api
      .get<{ data: CarnetData }>(`/personas/carnet/${customcode}`)
      .then((r: { data: { data: CarnetData } }) => setData(r.data.data))
      .catch((e: { response?: { status?: number } }) => {
        if (e?.response?.status === 404) setNotFound(true)
      })
      .finally(() => setLoading(false))
  }, [customcode])

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        {/* Cabecera institucional */}
        <div style={styles.header}>
          <div style={styles.headerIcon}>
            <Icon name="graduation" size={22} />
          </div>
          <div>
            <div style={styles.headerTitle}>UNEM · Samuel Robinson</div>
            <div style={styles.headerSub}>Verificación de carnet institucional</div>
          </div>
        </div>

        {loading && (
          <div style={styles.state}>
            <div style={styles.skeleton} />
            <div style={{ ...styles.skeleton, width: '60%', marginTop: 10 }} />
          </div>
        )}

        {!loading && notFound && (
          <div style={styles.state}>
            <Icon name="shield" size={36} style={{ opacity: 0.35 }} />
            <p style={styles.stateTitle}>Código no encontrado</p>
            <p style={styles.stateSub}>El código QR no corresponde a ningún carnet activo.</p>
          </div>
        )}

        {!loading && data && (
          <div style={styles.body}>
            {data.profile_image_url ? (
              <img src={data.profile_image_url} alt="Foto" style={styles.photo} />
            ) : (
              <div style={styles.photoPlaceholder}>
                <Icon name="user" size={38} style={{ opacity: 0.4 }} />
              </div>
            )}

            <h1 style={styles.name}>
              {data.firstnames} {data.lastnames}
            </h1>

            <div style={styles.badges}>
              {data.type_str.map((t) => (
                <span key={t} style={styles.badge}>
                  {t}
                </span>
              ))}
            </div>

            {data.additional.length > 0 && (
              <div style={styles.additional}>
                <Icon name="mapPin" size={14} style={{ opacity: 0.55 }} />
                <span>{data.additional.join(' · ')}</span>
              </div>
            )}

            <div style={styles.divider} />

            <div style={styles.codeRow}>
              <Icon name="idCard" size={16} style={{ opacity: 0.5 }} />
              <span style={styles.code}>{data.customcode}</span>
            </div>

            <div style={styles.validRow}>
              <Icon name="check" size={14} />
              <span>Carnet válido</span>
            </div>
          </div>
        )}

        <div style={styles.footer}>
          <button style={styles.backBtn} onClick={() => navigate('/')}>
            <Icon name="chevronRight" size={13} style={{ transform: 'rotate(180deg)' }} />
            Ir al inicio
          </button>
        </div>
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--background, #f5f5f5)',
    padding: '1.5rem',
    fontFamily: 'inherit',
  },
  card: {
    background: 'var(--card, #fff)',
    border: '1px solid var(--border, #e5e7eb)',
    borderRadius: 16,
    boxShadow: '0 4px 32px rgba(0,0,0,.08)',
    width: '100%',
    maxWidth: 380,
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '1.1rem 1.4rem',
    borderBottom: '1px solid var(--border, #e5e7eb)',
    background: 'var(--accent, #f3f4f6)',
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    background: 'var(--primary, #1d4ed8)',
    color: '#fff',
    display: 'grid',
    placeItems: 'center',
    flexShrink: 0,
  },
  headerTitle: {
    fontWeight: 700,
    fontSize: '0.9rem',
    color: 'var(--foreground, #111)',
  },
  headerSub: {
    fontSize: '0.72rem',
    color: 'var(--muted-foreground, #6b7280)',
    marginTop: 1,
  },
  body: {
    padding: '1.6rem 1.4rem 1rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    gap: 10,
  },
  photo: {
    width: 90,
    height: 110,
    objectFit: 'cover',
    borderRadius: 10,
    border: '2px solid var(--border, #e5e7eb)',
  },
  photoPlaceholder: {
    width: 90,
    height: 110,
    borderRadius: 10,
    background: 'var(--accent, #f3f4f6)',
    border: '2px solid var(--border, #e5e7eb)',
    display: 'grid',
    placeItems: 'center',
  },
  name: {
    fontSize: '1.15rem',
    fontWeight: 700,
    margin: 0,
    color: 'var(--foreground, #111)',
    lineHeight: 1.3,
  },
  badges: {
    display: 'flex',
    gap: 6,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  badge: {
    display: 'inline-block',
    padding: '2px 10px',
    borderRadius: 99,
    background: 'var(--primary, #1d4ed8)',
    color: '#fff',
    fontSize: '0.72rem',
    fontWeight: 600,
  },
  additional: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    fontSize: '0.8rem',
    color: 'var(--muted-foreground, #6b7280)',
  },
  divider: {
    width: '100%',
    height: 1,
    background: 'var(--border, #e5e7eb)',
    margin: '4px 0',
  },
  codeRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    fontFamily: 'monospace',
    fontSize: '1rem',
    letterSpacing: '0.12em',
    color: 'var(--foreground, #111)',
    fontWeight: 600,
  },
  code: {
    letterSpacing: '0.15em',
  },
  validRow: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    padding: '3px 12px',
    borderRadius: 99,
    background: '#ecfdf5',
    color: '#059669',
    fontSize: '0.75rem',
    fontWeight: 700,
    border: '1px solid #6ee7b7',
  },
  state: {
    padding: '2.5rem 1.4rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 8,
    textAlign: 'center',
  },
  stateTitle: {
    fontWeight: 700,
    margin: 0,
    fontSize: '1rem',
    color: 'var(--foreground, #111)',
  },
  stateSub: {
    margin: 0,
    fontSize: '0.82rem',
    color: 'var(--muted-foreground, #6b7280)',
  },
  skeleton: {
    width: '80%',
    height: 18,
    borderRadius: 6,
    background: 'var(--accent, #e5e7eb)',
    animation: 'pulse 1.5s ease-in-out infinite',
  },
  footer: {
    padding: '0.8rem 1.4rem',
    borderTop: '1px solid var(--border, #e5e7eb)',
    display: 'flex',
    justifyContent: 'center',
  },
  backBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    padding: '5px 14px',
    borderRadius: 8,
    border: '1px solid var(--border, #e5e7eb)',
    background: 'transparent',
    color: 'var(--muted-foreground, #6b7280)',
    fontSize: '0.8rem',
    cursor: 'pointer',
  },
}
