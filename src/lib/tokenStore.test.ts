import { describe, it, expect, beforeEach } from 'vitest'
import { tokenStore } from './api'

describe('tokenStore', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('guarda y lee access y refresh', () => {
    tokenStore.set('acceso', 'refresco')
    expect(tokenStore.access).toBe('acceso')
    expect(tokenStore.refresh).toBe('refresco')
  })

  it('no sobreescribe el refresh cuando no se pasa', () => {
    tokenStore.set('acceso', 'refresco')
    tokenStore.set('acceso-2')
    expect(tokenStore.access).toBe('acceso-2')
    expect(tokenStore.refresh).toBe('refresco')
  })

  it('clear elimina ambos tokens', () => {
    tokenStore.set('acceso', 'refresco')
    tokenStore.clear()
    expect(tokenStore.access).toBeNull()
    expect(tokenStore.refresh).toBeNull()
  })
})
