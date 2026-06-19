import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Icon } from './Icon'

const FEATURES = [
  {
    icon: 'fileCheck',
    titulo: 'Constancias al instante',
    desc: 'Emite y descarga tus documentos oficiales.',
  },
  {
    icon: 'shield',
    titulo: 'Verificación con QR',
    desc: 'Cada documento se valida con firma digital.',
  },
  {
    icon: 'idCard',
    titulo: 'Carnet y expediente',
    desc: 'Tu identidad institucional en un solo lugar.',
  },
]

/** Enlace superior contextual según la pantalla actual. */
function TopLink() {
  const { pathname } = useLocation()
  if (pathname === '/') {
    return (
      <div className="auth-toplink">
        ¿No tienes cuenta? <Link to="/registro">Regístrate</Link>
      </div>
    )
  }
  if (pathname.startsWith('/registro')) {
    return (
      <div className="auth-toplink">
        ¿Ya estás registrado? <Link to="/">Inicia sesión</Link>
      </div>
    )
  }
  return (
    <div className="auth-toplink">
      <Link to="/">Iniciar sesión</Link>
    </div>
  )
}

function Wordmark({ size = 24 }: { size?: number }) {
  return (
    <div
      className="ab-logo"
      style={size < 24 ? { width: 34, height: 34, borderRadius: 9 } : undefined}
    >
      <Icon name="graduation" size={size} />
    </div>
  )
}

/**
 * Layout del portal de acceso (fiel a docline-desing): panel de marca a la izquierda
 * y panel de formulario a la derecha. Cada pantalla provee el contenido de la card
 * (`auth-head` + `auth-form`/contenido).
 */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth-wrap">
      <aside className="auth-brand">
        <div className="ab-top">
          <Wordmark />
          <div className="wm">
            <b>DocLine</b>
            <span>UNEM · Samuel Robinson</span>
          </div>
        </div>
        <div className="ab-mid">
          <h1>Tus documentos académicos, en línea.</h1>
          <p>
            Gestiona tus constancias, tu carnet y tu expediente institucional de forma segura, desde
            un solo lugar.
          </p>
          <div className="ab-features">
            {FEATURES.map((f) => (
              <div className="ab-feat" key={f.titulo}>
                <div className="ic">
                  <Icon name={f.icon} size={19} />
                </div>
                <div className="tx">
                  <b>{f.titulo}</b>
                  <span>{f.desc}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="ab-foot">
          <b>Universidad Nacional Experimental del Magisterio Samuel Robinson</b>
          Control de Estudios · Sede Cumaná · Estado Sucre
        </div>
      </aside>

      <main className="auth-main">
        <TopLink />
        <div className="auth-card">
          <div className="auth-mobile-brand">
            <Wordmark size={18} />
            <div>
              <b>DocLine</b>
              <span>UNEM · Samuel Robinson</span>
            </div>
          </div>
          {children}
        </div>
      </main>
    </div>
  )
}
