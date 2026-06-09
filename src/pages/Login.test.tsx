import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '@/lib/auth'
import { Login } from './Login'

function renderLogin() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <Login />
      </AuthProvider>
    </MemoryRouter>
  )
}

describe('Login (validación de formulario)', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('muestra errores por campo al enviar vacío', async () => {
    const user = userEvent.setup()
    renderLogin()

    await user.click(screen.getByRole('button', { name: /aceptar/i }))

    expect(await screen.findByText('Ingrese su correo.')).toBeInTheDocument()
    expect(screen.getByText('Ingrese su clave.')).toBeInTheDocument()
  })

  it('valida el formato del correo', async () => {
    const user = userEvent.setup()
    renderLogin()

    await user.type(screen.getByLabelText('Correo'), 'no-es-correo')
    await user.type(screen.getByLabelText('Clave'), 'secreta')
    await user.click(screen.getByRole('button', { name: /aceptar/i }))

    expect(await screen.findByText('Ingrese un correo válido.')).toBeInTheDocument()
  })
})
