import { Link } from 'react-router-dom'
import { AuthShell } from '@/components/AuthShell'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export function NotFound() {
  return (
    <AuthShell>
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Página no encontrada</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          <p>La dirección que ingresó no existe o fue movida.</p>
          <Link to="/" className={buttonVariants({ className: 'w-full' })}>
            Volver al inicio
          </Link>
        </CardContent>
      </Card>
    </AuthShell>
  )
}
