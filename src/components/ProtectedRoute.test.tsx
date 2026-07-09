import { describe, it, expect, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import type { AxiosAdapter } from 'axios'
import { AuthProvider } from '@/lib/auth'
import { api } from '@/lib/api'
import { ProtectedRoute } from './ProtectedRoute'

const adaptadorOriginal = api.defaults.adapter

function renderConRutas() {
  return render(
    <MemoryRouter initialEntries={['/panel']}>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<p>pantalla de login</p>} />
          <Route
            path="/panel"
            element={
              <ProtectedRoute>
                <p>contenido protegido</p>
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  )
}

afterEach(() => {
  api.defaults.adapter = adaptadorOriginal
})

describe('ProtectedRoute', () => {
  it('redirige a "/" cuando no hay sesión', async () => {
    // Sin cookie válida, /auth/me devuelve 401 → sin sesión.
    renderConRutas()
    expect(await screen.findByText('pantalla de login')).toBeInTheDocument()
  })

  it('renderiza el contenido cuando hay sesión válida', async () => {
    // /auth/me responde con la cuenta (cookie enviada automáticamente).
    api.defaults.adapter = ((config) =>
      Promise.resolve({
        data: { data: { id: 1, email: 'u@uptos.edu.ve', estado: 1 } },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      })) as AxiosAdapter

    renderConRutas()
    expect(await screen.findByText('contenido protegido')).toBeInTheDocument()
  })
})
