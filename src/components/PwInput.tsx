import { useState } from 'react'
import { Icon } from './Icon'

/** Input de contraseña con icono candado y toggle mostrar/ocultar (estilo docline). */
export function PwInput({
  value,
  onChange,
  placeholder = '••••••••',
  autoComplete,
  maxLength,
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  autoComplete?: string
  maxLength?: number
}) {
  const [show, setShow] = useState(false)
  return (
    <div className="input-icon">
      <Icon name="lock" size={16} />
      <input
        className="input"
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        maxLength={maxLength}
        style={{ paddingLeft: '2.2rem', paddingRight: '2.4rem' }}
      />
      <button
        type="button"
        className="pw-toggle"
        onClick={() => setShow((s) => !s)}
        tabIndex={-1}
        aria-label="Mostrar u ocultar la clave"
      >
        <Icon name={show ? 'eyeOff' : 'eye'} size={16} />
      </button>
    </div>
  )
}
