import { Routes, Route } from 'react-router-dom'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { AuthLayout } from '@/components/AuthLayout'
import { Login } from '@/pages/Login'
import { Registro } from '@/pages/Registro'
import { Recuperar } from '@/pages/Recuperar'
import { Verificar } from '@/pages/Verificar'
import { Panel } from '@/pages/Panel'
import { CarnetPublico } from '@/pages/CarnetPublico'
import { NotFound } from '@/pages/NotFound'

export default function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <AuthLayout>
            <Login />
          </AuthLayout>
        }
      />
      <Route
        path="/registro"
        element={
          <AuthLayout>
            <Registro />
          </AuthLayout>
        }
      />
      <Route
        path="/recuperar"
        element={
          <AuthLayout>
            <Recuperar />
          </AuthLayout>
        }
      />
      <Route
        path="/validar"
        element={
          <AuthLayout>
            <Verificar />
          </AuthLayout>
        }
      />
      <Route
        path="/verificar/:codigo"
        element={
          <AuthLayout>
            <Verificar />
          </AuthLayout>
        }
      />
      <Route
        path="/panel"
        element={
          <ProtectedRoute>
            <Panel />
          </ProtectedRoute>
        }
      />
      <Route path="/c/:customcode" element={<CarnetPublico />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
