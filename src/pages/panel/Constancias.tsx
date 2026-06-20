import { useState } from 'react'
import { Card, Btn, InfoBanner } from '@/components/docline-ui'
import { Icon } from '@/components/Icon'
import { api } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { descargarPdfBase64 } from '@/lib/descargas'
import { mensajeDeError } from '@/lib/parseError'

/** Constancias de estudios permitidas a un egresado (graduado): solo récord de notas. */
const RECORDS_GRADUADO = new Set(['Notas Definitivas', 'Record Unidad Curricular'])

interface Doc {
  value: string
  label: string
  desc: string
  icon: string
}

/** Tipos de constancia de estudios — `value` = tipo legacy que espera SICE/VConstancia. */
const DOCS_ESTUDIOS: Doc[] = [
  {
    value: 'Constancia de Estudios',
    label: 'Constancia de Estudios',
    desc: 'Acredita tu condición de estudiante regular.',
    icon: 'graduation',
  },
  {
    value: 'Buena Conducta',
    label: 'Constancia de Buena Conducta',
    desc: 'Certifica conducta intachable en la institución.',
    icon: 'shield',
  },
  {
    value: 'Constancia de Fundayacucho',
    label: 'Constancia de Fundayacucho',
    desc: 'Para trámites de beca Fundayacucho.',
    icon: 'award',
  },
  {
    value: 'Constancia de Inscripcion',
    label: 'Constancia de Inscripción',
    desc: 'Comprueba tu inscripción en el período activo.',
    icon: 'fileCheck',
  },
  {
    value: 'Reporte de Inscripcion',
    label: 'Reporte de Inscripción',
    desc: 'Detalle de asignaturas inscritas.',
    icon: 'clipboard',
  },
  {
    value: 'Notas Definitivas',
    label: 'Récord de Notas por Trimestre',
    desc: 'Notas definitivas agrupadas por trimestre.',
    icon: 'fileText',
  },
  {
    value: 'Record Unidad Curricular',
    label: 'Récord de Notas por Trayecto',
    desc: 'Notas por unidad curricular y trayecto.',
    icon: 'bookOpen',
  },
]

/** Tipos de constancia de trabajo (SIGESP). */
const DOCS_TRABAJO: Doc[] = [
  {
    value: 'Constancia de Trabajo',
    label: 'Constancia de Trabajo',
    desc: 'Acredita tu relación laboral vigente.',
    icon: 'briefcase',
  },
  {
    value: 'Constancia Sueldo Integral',
    label: 'Constancia de Sueldo Integral',
    desc: 'Detalle del sueldo integral mensual.',
    icon: 'fileText',
  },
  {
    value: 'Constancia Sueldo Base',
    label: 'Constancia de Sueldo Base',
    desc: 'Detalle del sueldo base mensual.',
    icon: 'fileText',
  },
  {
    value: 'Constancia de Retencion FAOV',
    label: 'Retención FAOV',
    desc: 'Constancia de retenciones FAOV.',
    icon: 'fileCheck',
  },
  {
    value: 'Constancia de Retencion IPASME',
    label: 'Retención IPASME',
    desc: 'Constancia de retenciones IPASME.',
    icon: 'fileCheck',
  },
  {
    value: 'Relacion de Permisos',
    label: 'Relación de Permisos',
    desc: 'Permisos solicitados y aprobados.',
    icon: 'clipboard',
  },
]

interface GenerarResp {
  pdf_base64: string
  codigo_publico?: string
  url_verificacion?: string
}

function DocCard({
  doc,
  checked,
  disabled,
  onToggle,
}: {
  doc: Doc
  checked: boolean
  disabled?: boolean
  onToggle: () => void
}) {
  return (
    <div
      className={'doc-card' + (checked ? ' checked' : '') + (disabled ? ' disabled' : '')}
      onClick={disabled ? undefined : onToggle}
      style={disabled ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
      aria-disabled={disabled}
    >
      <div className="dc-icon">
        <Icon name={doc.icon} size={17} />
      </div>
      <div className="dc-text">
        <b>{doc.label}</b>
        <span>{disabled ? 'No disponible para egresados.' : doc.desc}</span>
      </div>
      <input
        type="checkbox"
        className="cbx"
        checked={checked}
        disabled={disabled}
        readOnly
        tabIndex={-1}
      />
    </div>
  )
}

export function Constancias({ tipo }: { tipo: 'estudios' | 'trabajo' }) {
  const { cuenta } = useAuth()
  const docs = tipo === 'estudios' ? DOCS_ESTUDIOS : DOCS_TRABAJO
  const endpoint = tipo === 'estudios' ? '/constancias/estudios' : '/constancias/trabajo'
  // Egresado sin inscripción vigente: solo récord de notas por trayecto/trimestre.
  const soloRecord =
    tipo === 'estudios' && (cuenta?.es_graduado ?? false) && !(cuenta?.es_estudiante ?? false)
  const permitido = (v: string) => !soloRecord || RECORDS_GRADUADO.has(v)
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [resultado, setResultado] = useState<{ codigo?: string; url?: string } | null>(null)

  const toggle = (v: string) => {
    if (!permitido(v)) return
    const n = new Set(sel)
    if (n.has(v)) n.delete(v)
    else n.add(v)
    setSel(n)
    setResultado(null)
  }

  async function descargar() {
    if (sel.size === 0) return
    setError('')
    setResultado(null)
    setCargando(true)
    try {
      const { data } = await api.post<GenerarResp>(endpoint, { data: [...sel].join(',') })
      if (data.pdf_base64) {
        descargarPdfBase64(data.pdf_base64, `constancia-${data.codigo_publico ?? tipo}.pdf`)
      }
      setResultado({ codigo: data.codigo_publico, url: data.url_verificacion })
    } catch (e) {
      setError(mensajeDeError(e, 'No se pudo generar la constancia.'))
    } finally {
      setCargando(false)
    }
  }

  const count = sel.size
  return (
    <div className="fade-in">
      <div className="page-head">
        <h1>{tipo === 'estudios' ? 'Constancias de estudios' : 'Constancias de trabajo'}</h1>
        <p>
          {tipo === 'estudios'
            ? 'Genera constancias académicas oficiales de tu condición de estudiante.'
            : 'Genera constancias laborales del personal.'}
        </p>
      </div>

      <InfoBanner>
        {soloRecord
          ? 'Como egresado puedes emitir tu récord de notas por trayecto y por trimestre. Se descargan en PDF con firma digital y código de verificación.'
          : 'Selecciona uno o varios documentos y descárgalos en PDF. Las constancias se emiten con firma digital institucional y código de verificación.'}
      </InfoBanner>

      {error && (
        <div className="info-banner" style={{ marginTop: '1.4rem', color: 'var(--destructive)' }}>
          <Icon name="info" size={18} />
          {error}
        </div>
      )}
      {resultado && (
        <div className="info-banner" style={{ marginTop: '1.4rem' }}>
          <Icon name="check" size={18} />
          <span>
            Constancia generada y descargada.
            {resultado.codigo ? ` Código de verificación: ${resultado.codigo}` : ''}
          </span>
        </div>
      )}

      <Card style={{ marginTop: '1.4rem' }}>
        <div className="card-body">
          <div className="doc-grid">
            {docs.map((d) => (
              <DocCard
                key={d.value}
                doc={d}
                checked={sel.has(d.value)}
                disabled={!permitido(d.value)}
                onToggle={() => toggle(d.value)}
              />
            ))}
          </div>
        </div>
        <div className="card-foot">
          <span className="left">
            {count === 0 ? (
              'Ningún documento seleccionado'
            ) : (
              <span>
                <b style={{ color: 'var(--foreground)' }}>{count}</b> documento
                {count > 1 ? 's' : ''} seleccionado
                {count > 1 ? 's' : ''}
              </span>
            )}
          </span>
          <div className="grow" />
          <Btn variant="ghost" onClick={() => setSel(new Set())} disabled={count === 0 || cargando}>
            Limpiar
          </Btn>
          <Btn
            variant="primary"
            icon="download"
            onClick={descargar}
            disabled={count === 0 || cargando}
          >
            Descargar {count > 0 ? `(${count})` : ''}
          </Btn>
        </div>
      </Card>
    </div>
  )
}
