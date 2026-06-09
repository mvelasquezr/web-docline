import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '@/lib/auth'

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { cuenta, cargando } = useAuth()

  if (cargando) {
    return (
      <div className="grid min-h-screen place-items-center text-muted-foreground">Cargando…</div>
    )
  }
  if (!cuenta) {
    return <Navigate to="/" replace />
  }
  return <>{children}</>
}
