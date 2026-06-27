/* Primitivos UI estilo shadcn (port de docline-desing/docline/ui.jsx) — fiel al diseño. */
import type { CSSProperties, ReactNode, InputHTMLAttributes, SelectHTMLAttributes } from 'react'
import { Icon } from './Icon'

export function Card({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div className="card" style={style}>
      {children}
    </div>
  )
}

export function CardHead({
  title,
  desc,
  right,
  noBorder,
}: {
  title: ReactNode
  desc?: ReactNode
  right?: ReactNode
  noBorder?: boolean
}) {
  return (
    <div
      className={'card-head' + (noBorder ? ' no-border' : '')}
      style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <h3>{title}</h3>
        {desc && <p>{desc}</p>}
      </div>
      {right && <div className="card-head-right">{right}</div>}
    </div>
  )
}

type BtnVariant = 'primary' | 'outline' | 'ghost' | 'destructive'

export function Btn({
  variant = 'primary',
  size,
  icon,
  children,
  onClick,
  type = 'button',
  disabled,
  style,
}: {
  variant?: BtnVariant
  size?: 'sm' | 'lg'
  icon?: string
  children?: ReactNode
  onClick?: () => void
  type?: 'button' | 'submit'
  disabled?: boolean
  style?: CSSProperties
}) {
  const cls = `btn btn-${variant}` + (size ? ` btn-${size}` : '')
  return (
    <button type={type} className={cls} onClick={onClick} disabled={disabled} style={style}>
      {icon && <Icon name={icon} size={size === 'sm' ? 15 : 16} />}
      {children}
    </button>
  )
}

export function Badge({
  variant = 'muted',
  children,
  dot,
}: {
  variant?: string
  children: ReactNode
  dot?: boolean
}) {
  return (
    <span className={`badge badge-${variant}`}>
      {dot && <span className="dot" />}
      {children}
    </span>
  )
}

export function Field({
  label,
  hint,
  required,
  children,
  span2,
}: {
  label?: ReactNode
  hint?: ReactNode
  required?: boolean
  children: ReactNode
  span2?: boolean
}) {
  return (
    <div className={'field' + (span2 ? ' col-2' : '')}>
      {label && (
        <label>
          {label}
          {required && <span className="req">*</span>}
        </label>
      )}
      {children}
      {hint && <span className="hint">{hint}</span>}
    </div>
  )
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input className="input" {...props} />
}

export function Plain({ value }: { value: ReactNode }) {
  return <div className="input-plain">{value}</div>
}

export function Select({ children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className="select" {...rest}>
      {children}
    </select>
  )
}

export function SelectOptions({
  options,
}: {
  options: Array<string | { value: string; label: string }>
}) {
  return (
    <>
      {options.map((o, i) => (
        <option key={i} value={typeof o === 'object' ? o.value : o}>
          {typeof o === 'object' ? o.label : o}
        </option>
      ))}
    </>
  )
}

export function TabsLine({
  tabs,
  active,
  onChange,
}: {
  tabs: Array<{ id: string; label: string }>
  active: string
  onChange: (id: string) => void
}) {
  return (
    <div className="tabs-line">
      {tabs.map((t) => (
        <button
          key={t.id}
          className={'tab-line' + (active === t.id ? ' active' : '')}
          onClick={() => onChange(t.id)}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}

export function SectionTitle({ icon, children }: { icon?: string; children: ReactNode }) {
  return (
    <div className="section-title">
      {icon && <Icon name={icon} size={15} />}
      {children}
    </div>
  )
}

export function InfoBanner({ children, icon = 'info' }: { children: ReactNode; icon?: string }) {
  return (
    <div className="info-banner">
      <Icon name={icon} size={18} />
      {children}
    </div>
  )
}
