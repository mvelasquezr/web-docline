import { api } from './api'

/** Cambia la clave (requiere la clave actual). PATCH /cuenta/clave. */
export async function cambiarClave(claveActual: string, password: string): Promise<void> {
  await api.patch('/cuenta/clave', { clave_actual: claveActual, password })
}

/** Cambia el correo (requiere la clave para confirmar). PATCH /cuenta/correo. */
export async function cambiarCorreo(password: string, email: string): Promise<void> {
  await api.patch('/cuenta/correo', { password, email })
}
