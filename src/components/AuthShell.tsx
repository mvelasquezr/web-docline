import type { ReactNode } from 'react'
import { Header } from './Header'

/** Contenedor centrado para las pantallas públicas (login, registro, etc.). */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-muted/40 to-background">
      <Header />
      <main className="mx-auto flex max-w-md flex-col gap-6 px-4 py-10">{children}</main>
    </div>
  )
}
