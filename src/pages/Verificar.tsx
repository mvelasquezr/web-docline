import { useEffect, useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { AxiosError } from 'axios'
import { Btn, Field } from '@/components/docline-ui'
import { Icon } from '@/components/Icon'
import { api } from '@/lib/api'
import { mensajeDeError } from '@/lib/parseError'
import type { ConstanciaInfo, VerificarResponse } from '@/lib/types'

type Resultado = { ok: true; data: ConstanciaInfo; codigo: string } | { ok: false } | null

/**
 * Validar documento por código. En `/verificar/:codigo` verifica automáticamente
 * (destino del QR); en `/validar` muestra el campo para escribir el código.
 */
export function Verificar() {
  const { codigo: codigoParam } = useParams<{ codigo: string }>()
  const [codigo, setCodigo] = useState(codigoParam ?? '')
  const [resultado, setResultado] = useState<Resultado>(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  async function verificar(c: string) {
    const cod = c.trim()
    if (!cod) return
    setError('')
    setResultado(null)
    setCargando(true)
    try {
      const { data } = await api.get<VerificarResponse>(`/verificar/${encodeURIComponent(cod)}`)
      setResultado({ ok: true, data: data.constancia, codigo: cod })
    } catch (err) {
      const status = err instanceof AxiosError ? err.response?.status : undefined
      if (status && status >= 400 && status < 500) {
        setResultado({ ok: false })
      } else {
        setError(mensajeDeError(err, 'No se pudo verificar el documento. Intente de nuevo.'))
      }
    } finally {
      setCargando(false)
    }
  }

  // Si llega por QR (con :codigo), verifica al cargar (diferido para no llamar a
  // setState de forma síncrona dentro del efecto).
  useEffect(() => {
    if (!codigoParam) return
    const t = setTimeout(() => void verificar(codigoParam), 0)
    return () => clearTimeout(t)
  }, [codigoParam])

  function submit(e: FormEvent) {
    e.preventDefault()
    void verificar(codigo)
  }

  return (
    <>
      <div className="auth-head">
        <span className="eyebrow">
          <Icon name="shield" size={15} /> Verificación pública
        </span>
        <h2>Validar documento</h2>
        <p>
          Introduce el código de verificación impreso en el documento para comprobar su
          autenticidad.
        </p>
      </div>

      <form className="auth-form" onSubmit={submit}>
        <Field label="Código de verificación">
          <input
            className="input code-input"
            value={codigo}
            onChange={(e) => {
              setCodigo(e.target.value)
              setResultado(null)
            }}
            placeholder="XXXX-XXXX-XXXX"
            maxLength={40}
          />
        </Field>

        <Btn
          variant="primary"
          size="lg"
          type="submit"
          icon="search"
          style={{ width: '100%' }}
          disabled={cargando || codigo.trim() === ''}
        >
          {cargando ? 'Verificando…' : 'Verificar documento'}
        </Btn>

        {error && (
          <div className="info-banner" style={{ color: 'var(--destructive)' }}>
            <Icon name="info" size={18} />
            {error}
          </div>
        )}

        {resultado?.ok && (
          <div className="verify-result">
            <div className="vr-head ok">
              <div className="vic">
                <Icon name="check" size={20} />
              </div>
              <div className="vt">
                <b>Documento válido</b>
                <span>Emitido por la UPTOS · firma digital verificada</span>
              </div>
            </div>
            <div className="vr-body">
              <div className="vr-row">
                <span className="k">Tipo</span>
                <span className="v">{resultado.data.tipo}</span>
              </div>
              <div className="vr-row">
                <span className="k">Titular</span>
                <span className="v">{resultado.data.titular}</span>
              </div>
              <div className="vr-row">
                <span className="k">Cédula</span>
                <span className="v mono">{resultado.data.cedula}</span>
              </div>
              <div className="vr-row">
                <span className="k">Fecha de emisión</span>
                <span className="v">{resultado.data.fecha_emision}</span>
              </div>
              <div className="vr-row">
                <span className="k">Código</span>
                <span className="v mono">{resultado.codigo}</span>
              </div>
            </div>
          </div>
        )}

        {resultado && !resultado.ok && (
          <div className="verify-result">
            <div className="vr-head bad">
              <div className="vic">
                <Icon name="x" size={20} />
              </div>
              <div className="vt">
                <b>Código no encontrado</b>
                <span>El documento no existe, fue anulado o el código es inválido.</span>
              </div>
            </div>
          </div>
        )}
      </form>
    </>
  )
}
