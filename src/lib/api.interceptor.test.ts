import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { api, tokenStore, authEvents } from './api'

const adaptadorOriginal = api.defaults.adapter

function error401(config: InternalAxiosRequestConfig): AxiosError {
  const response = { data: {}, status: 401, statusText: 'Unauthorized', headers: {}, config }
  return new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, undefined, response as any)
}

function ok(config: InternalAxiosRequestConfig, data: unknown) {
  return { data, status: 200, statusText: 'OK', headers: {}, config }
}

beforeEach(() => {
  localStorage.clear()
  tokenStore.set('viejo-access', 'refresh-token')
})

afterEach(() => {
  api.defaults.adapter = adaptadorOriginal
  vi.restoreAllMocks()
})

describe('interceptor de respuesta 401', () => {
  it('en 401 refresca el token y reintenta con el nuevo Bearer', async () => {
    let llamadas = 0
    api.defaults.adapter = ((config: InternalAxiosRequestConfig) => {
      llamadas++
      if (llamadas === 1) return Promise.reject(error401(config))
      return Promise.resolve(ok(config, { echoAuth: config.headers.Authorization }))
    }) as typeof api.defaults.adapter

    vi.spyOn(axios, 'post').mockResolvedValue({
      data: { access_token: 'nuevo-access', refresh_token: 'nueva-refresh' },
    })

    const res = await api.get('/constancias')

    expect(llamadas).toBe(2) // petición original + reintento
    expect(res.data.echoAuth).toBe('Bearer nuevo-access')
    expect(tokenStore.access).toBe('nuevo-access')
  })

  it('si el refresh falla, limpia tokens y emite el evento de logout', async () => {
    api.defaults.adapter = ((config: InternalAxiosRequestConfig) =>
      Promise.reject(error401(config))) as typeof api.defaults.adapter

    vi.spyOn(axios, 'post').mockRejectedValue(new Error('refresh caducado'))

    let logout = false
    const onLogout = () => {
      logout = true
    }
    authEvents.addEventListener('logout', onLogout)

    await expect(api.get('/constancias')).rejects.toBeInstanceOf(Error)

    expect(tokenStore.access).toBeNull()
    expect(logout).toBe(true)
    authEvents.removeEventListener('logout', onLogout)
  })

  it('no intenta refrescar en llamadas de autenticación', async () => {
    const postSpy = vi.spyOn(axios, 'post')
    api.defaults.adapter = ((config: InternalAxiosRequestConfig) =>
      Promise.reject(error401(config))) as typeof api.defaults.adapter

    await expect(api.post('/auth/login', {})).rejects.toBeTruthy()
    expect(postSpy).not.toHaveBeenCalled() // no se disparó /auth/refresh
  })
})
