import { useEffect, useRef, useState } from 'react'
import { Card, Btn } from '@/components/docline-ui'
import { Icon } from '@/components/Icon'
import { api } from '@/lib/api'
import { mensajeDeError } from '@/lib/parseError'
import { getFotoDataUrl } from '@/lib/perfil'
import { useAuth } from '@/lib/auth'

/** Cambiar foto de perfil (dropzone) → POST /perfil/foto (multipart) sobre MinIO. */
export function Foto({ onNav }: { onNav: (id: string) => void }) {
  const { refrescarCuenta } = useAuth()
  const [preview, setPreview] = useState<string | null>(null)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  // Foto actual en base64 (no hay URL pública) — solo si el usuario no eligió otra.
  useEffect(() => {
    let vivo = true
    void getFotoDataUrl().then((url) => {
      if (vivo && url) setPreview((actual) => actual ?? url)
    })
    return () => {
      vivo = false
    }
  }, [])

  function elegir(file?: File) {
    if (!file || !file.type.startsWith('image/')) return
    setError('')
    setArchivo(file)
    const r = new FileReader()
    r.onload = (e) => setPreview(e.target?.result as string)
    r.readAsDataURL(file)
  }

  async function guardar() {
    if (!archivo) return
    setError('')
    setCargando(true)
    try {
      const fd = new FormData()
      fd.append('foto', archivo)
      await api.post('/perfil/foto', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      await refrescarCuenta()
      onNav('inicio')
    } catch (e) {
      setError(mensajeDeError(e, 'No se pudo actualizar la foto.'))
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="fade-in">
      <div className="page-head">
        <h1>Cambiar foto de perfil</h1>
        <p>Sube una nueva fotografía. Se usará en tu expediente y en tu carnet institucional.</p>
      </div>

      {error && (
        <div
          className="info-banner"
          style={{ marginBottom: '1.2rem', color: 'var(--destructive)' }}
        >
          <Icon name="info" size={18} />
          {error}
        </div>
      )}

      <Card style={{ maxWidth: 760 }}>
        <div className="card-body">
          <div className="foto-layout">
            <div className="foto-current">
              {preview ? (
                <img src={preview} alt="Vista previa" />
              ) : (
                <div
                  style={{
                    display: 'grid',
                    placeItems: 'center',
                    aspectRatio: '5 / 6',
                    background: 'var(--muted)',
                    borderRadius: 12,
                    color: 'var(--muted-foreground)',
                  }}
                >
                  <Icon name="user" size={48} />
                </div>
              )}
              <span className="muted" style={{ fontSize: '0.78rem' }}>
                {archivo ? 'Nueva foto' : 'Foto actual'}
              </span>
            </div>
            <div className="foto-right">
              <div
                className="dropzone"
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault()
                  e.currentTarget.classList.add('drag')
                }}
                onDragLeave={(e) => e.currentTarget.classList.remove('drag')}
                onDrop={(e) => {
                  e.preventDefault()
                  e.currentTarget.classList.remove('drag')
                  elegir(e.dataTransfer.files[0])
                }}
              >
                <div className="dz-ic">
                  <Icon name="upload" size={22} />
                </div>
                <b>Arrastra una imagen o haz clic para subir</b>
                <span>JPG o PNG · máx. 2 MB · idealmente 600 × 720 px</span>
                <input
                  ref={inputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  hidden
                  onChange={(e) => elegir(e.target.files?.[0])}
                />
              </div>
              {archivo && (
                <div className="foto-filename">
                  <Icon name="image" size={14} /> {archivo.name}
                </div>
              )}
              <ul className="foto-tips">
                <li>
                  <Icon name="check" size={14} /> Rostro centrado, fondo blanco y buena iluminación.
                </li>
                <li>
                  <Icon name="check" size={14} /> Sin lentes oscuros ni accesorios que cubran el
                  rostro.
                </li>
                <li>
                  <Icon name="check" size={14} /> Usar vestimenta adecuada y sin escotes.
                </li>
                <li>
                  <Icon name="check" size={14} /> Caballeros sin zarcillos.
                </li>
                <li>
                  <Icon name="check" size={14} /> Formato vertical tipo carnet.
                </li>
              </ul>
            </div>
          </div>
        </div>
        <div className="card-foot">
          <span className="left">La foto se guarda en tu perfil institucional.</span>
          <div className="grow" />
          <Btn variant="ghost" onClick={() => onNav('inicio')} disabled={cargando}>
            Cancelar
          </Btn>
          <Btn variant="primary" icon="check" disabled={!archivo || cargando} onClick={guardar}>
            Guardar foto
          </Btn>
        </div>
      </Card>
    </div>
  )
}
