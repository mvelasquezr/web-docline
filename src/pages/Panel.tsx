import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '@/components/Icon'
import { Card } from '@/components/docline-ui'
import { useAuth } from '@/lib/auth'
import { Notas } from './panel/Notas'
import { MiCuenta } from './panel/MiCuenta'
import { Constancias } from './panel/Constancias'
import { Inscripcion } from './panel/Inscripcion'
import { Expediente } from './panel/Expediente'
import { Inicio } from './panel/Inicio'
import { Foto } from './panel/Foto'

interface NavItem {
  id: string
  label: string
  icon: string
  crumb: string
}
interface NavGroup {
  group: string
  items: NavItem[]
}

/** Roles base de la cuenta que gobiernan el menú. */
interface Roles {
  esEstudianteActivo: boolean
  esGraduado: boolean
  esDocente: boolean
  esTrabajador: boolean
}

/** Construye el menú según los roles de la cuenta. */
function construirNav({
  esEstudianteActivo,
  esGraduado,
  esDocente,
  esTrabajador,
}: Roles): NavGroup[] {
  const academico: NavItem[] = []
  // Expediente: estudiante activo (editable) o graduado (solo lectura).
  if (esEstudianteActivo || esGraduado) {
    academico.push({
      id: 'expediente',
      label: 'Expediente estudiante',
      icon: 'user',
      crumb: 'Expediente',
    })
  }
  // Inscripción solo para estudiante con inscripción vigente.
  if (esEstudianteActivo) {
    academico.push({
      id: 'inscripcion',
      label: 'Inscripción',
      icon: 'clipboard',
      crumb: 'Inscripción',
    })
  }
  if (esDocente) {
    academico.push({ id: 'notas', label: 'Carga de notas', icon: 'bookOpen', crumb: 'Notas' })
  }

  const documentos: NavItem[] = []
  // Constancias de estudios: estudiante activo (todas) o graduado (solo récord de notas).
  if (esEstudianteActivo || esGraduado) {
    documentos.push({
      id: 'const-est',
      label: 'Constancias de estudios',
      icon: 'graduation',
      crumb: 'Constancias de estudios',
    })
  }
  if (esTrabajador) {
    documentos.push({
      id: 'const-tra',
      label: 'Constancias de trabajo',
      icon: 'briefcase',
      crumb: 'Constancias de trabajo',
    })
  }

  return [
    {
      group: 'Principal',
      items: [{ id: 'inicio', label: 'Inicio', icon: 'idCard', crumb: 'Inicio' }],
    },
    ...(academico.length ? [{ group: 'Académico', items: academico }] : []),
    ...(documentos.length ? [{ group: 'Documentos', items: documentos }] : []),
    {
      group: 'Cuenta',
      items: [{ id: 'cuenta', label: 'Mi cuenta', icon: 'settings', crumb: 'Mi cuenta' }],
    },
  ]
}

export function Panel() {
  const { cuenta, logout } = useAuth()
  const navigate = useNavigate()
  const [active, setActive] = useState('inicio')
  const [dark, setDark] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // La cuenta del directorio viene plana (es_docente/es_estudiante/… al tope).
  const esEstudianteActivo = cuenta?.es_estudiante ?? false
  const esGraduado = cuenta?.es_graduado ?? false
  const esDocente = cuenta?.es_docente ?? false
  const esTrabajador = cuenta?.es_trabajador ?? false
  const nombre = `${cuenta?.nombres ?? ''} ${cuenta?.apellidos ?? ''}`.trim()
  const cedula = cuenta?.cedula
  const correo = cuenta?.correo ?? cuenta?.email

  const nav = useMemo(
    () => construirNav({ esEstudianteActivo, esGraduado, esDocente, esTrabajador }),
    [esEstudianteActivo, esGraduado, esDocente, esTrabajador]
  )
  const crumb =
    nav.flatMap((g) => g.items).find((i) => i.id === active)?.crumb ||
    (active === 'foto' ? 'Cambiar foto' : '')

  async function salir() {
    await logout()
    void navigate('/')
  }

  return (
    <div className={'app' + (dark ? ' dark' : '')}>
      {sidebarOpen && <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />}
      <aside className={'sidebar' + (sidebarOpen ? ' sidebar--open' : '')}>
        <div className="brand">
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 9,
              background: 'var(--primary)',
              color: 'var(--primary-foreground)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <Icon name="graduation" size={18} />
          </div>
          <div className="wordmark">
            <b>DocLine</b>
            <span>UNEM · Samuel Robinson</span>
          </div>
        </div>

        <nav className="nav">
          {nav.map((g) => (
            <div key={g.group}>
              <div className="nav-label">{g.group}</div>
              {g.items.map((it) => (
                <button
                  key={it.id}
                  className={'nav-item' + (active === it.id ? ' active' : '')}
                  onClick={() => {
                    setActive(it.id)
                    setSidebarOpen(false)
                  }}
                >
                  <Icon name={it.icon} size={17} />
                  {it.label}
                  {active === it.id && <Icon name="chevronRight" size={14} className="chev" />}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="user-chip" onClick={() => setActive('cuenta')}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: '50%',
                background: 'var(--accent)',
                color: 'var(--accent-foreground)',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              <Icon name="user" size={16} />
            </div>
            <div className="meta">
              <b>{nombre || correo}</b>
              <span className="num">C.I. {cedula}</span>
            </div>
            <Icon name="chevronsUpDown" size={15} className="chev" />
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button
            className="icon-btn hamburger"
            title="Menú"
            onClick={() => setSidebarOpen((v) => !v)}
          >
            <Icon name={sidebarOpen ? 'x' : 'menu'} size={20} />
          </button>
          <div className="crumb">
            <span>DocLine</span>
            <Icon name="chevronRight" size={14} className="sep" />
            <b>{crumb}</b>
          </div>
          <div className="spacer" />
          <button className="icon-btn" title="Cambiar tema" onClick={() => setDark((d) => !d)}>
            <Icon name={dark ? 'sun' : 'moon'} size={18} />
          </button>
          <div style={{ width: 1, height: 24, background: 'var(--border)', margin: '0 0.3rem' }} />
          <button className="icon-btn" title="Salir" onClick={salir}>
            <Icon name="logout" size={18} />
          </button>
        </header>

        <div className="content">
          <div className="content-inner" key={active}>
            {active === 'notas' ? (
              <Notas />
            ) : active === 'expediente' ? (
              <Expediente />
            ) : active === 'inscripcion' ? (
              <Inscripcion />
            ) : active === 'const-est' ? (
              <Constancias tipo="estudios" />
            ) : active === 'const-tra' ? (
              <Constancias tipo="trabajo" />
            ) : active === 'cuenta' ? (
              <MiCuenta correoActual={correo} />
            ) : active === 'foto' ? (
              <Foto onNav={setActive} />
            ) : active === 'inicio' ? (
              <Inicio cuenta={cuenta} onNav={setActive} />
            ) : (
              <EnConstruccion titulo={crumb} />
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

function EnConstruccion({ titulo }: { titulo: string }) {
  return (
    <div className="fade-in">
      <div className="page-head">
        <h1>{titulo}</h1>
        <p>Este módulo está en construcción.</p>
      </div>
      <Card>
        <div
          className="card-body"
          style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--muted-foreground)' }}
        >
          <Icon name="clock" size={28} />
          <p style={{ marginTop: '0.6rem' }}>Próximamente.</p>
        </div>
      </Card>
    </div>
  )
}
