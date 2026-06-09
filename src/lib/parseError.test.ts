import { describe, it, expect } from 'vitest'
import { AxiosError } from 'axios'
import { mensajeDeError } from './parseError'

function axiosConRespuesta(data: unknown, code?: string): AxiosError {
  const err = new AxiosError('boom', code)
  // @ts-expect-error: respuesta mínima suficiente para la prueba
  err.response = { data }
  return err
}

describe('mensajeDeError', () => {
  it('prioriza el mensaje del backend', () => {
    const err = axiosConRespuesta({ mensaje: 'Credenciales inválidas' })
    expect(mensajeDeError(err, 'fallback')).toBe('Credenciales inválidas')
  })

  it('reporta timeout cuando el código es ECONNABORTED', () => {
    const err = new AxiosError('timeout', 'ECONNABORTED')
    expect(mensajeDeError(err, 'fallback')).toMatch(/tardó demasiado/i)
  })

  it('reporta problema de red cuando el código es ERR_NETWORK', () => {
    const err = new AxiosError('network', 'ERR_NETWORK')
    expect(mensajeDeError(err, 'fallback')).toMatch(/conexión/i)
  })

  it('usa el fallback cuando la respuesta no trae mensaje', () => {
    const err = axiosConRespuesta({ algo: 'otro' }, 'ERR_BAD_REQUEST')
    expect(mensajeDeError(err, 'fallback')).toBe('fallback')
  })

  it('usa el fallback para errores que no son de axios', () => {
    expect(mensajeDeError(new Error('x'), 'fallback')).toBe('fallback')
    expect(mensajeDeError('texto', 'fallback')).toBe('fallback')
  })
})
