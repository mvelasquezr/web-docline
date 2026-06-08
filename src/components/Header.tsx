import type { ReactNode } from 'react'
import { GraduationCap } from 'lucide-react'

export function Header({ children }: { children?: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b bg-card/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <GraduationCap className="size-6" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold leading-tight sm:text-base">
            Universidad Politécnica Territorial del Oeste de Sucre
          </p>
          <p className="truncate text-xs text-muted-foreground">
            «Clodosbaldo Russián» · Documentos en Línea
          </p>
        </div>
        {children}
      </div>
    </header>
  )
}
