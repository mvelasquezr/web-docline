import { cn } from '@/lib/utils'
import { Check } from 'lucide-react'

interface Props {
  palabras: string[]
  seleccionadas: string[]
  onToggle: (palabra: string) => void
  max: number
}

/** Cuadrícula de palabras seleccionables (frase semilla estilo wallet). */
export function SeleccionPalabras({ palabras, seleccionadas, onToggle, max }: Props) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {palabras.map((palabra, i) => {
        const activa = seleccionadas.includes(palabra)
        const bloqueada = !activa && seleccionadas.length >= max
        return (
          <button
            key={`${palabra}-${i}`}
            type="button"
            disabled={bloqueada}
            aria-pressed={activa}
            aria-disabled={bloqueada}
            aria-label={`${palabra}${activa ? ' (seleccionada)' : ''}`}
            onClick={() => onToggle(palabra)}
            className={cn(
              'flex items-center justify-between gap-1 rounded-lg border px-3 py-2 text-sm transition-colors',
              activa
                ? 'border-primary bg-primary/10 font-medium text-primary'
                : 'border-input hover:bg-accent',
              bloqueada && 'cursor-not-allowed opacity-40'
            )}
          >
            <span className="truncate">{palabra}</span>
            {activa && <Check className="size-4 shrink-0" aria-hidden="true" />}
          </button>
        )
      })}
    </div>
  )
}
