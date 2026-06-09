import { describe, it, expect } from 'vitest'
import { hrefSeguro } from './urls'

describe('hrefSeguro', () => {
  it('acepta http y https y normaliza', () => {
    expect(hrefSeguro('https://uptos.edu.ve/verificar/abc')).toBe(
      'https://uptos.edu.ve/verificar/abc'
    )
    expect(hrefSeguro('http://localhost:8000/x')).toBe('http://localhost:8000/x')
  })

  it('rechaza esquemas peligrosos', () => {
    expect(hrefSeguro('javascript:alert(1)')).toBeUndefined()
    expect(hrefSeguro('data:text/html,<script>1</script>')).toBeUndefined()
    expect(hrefSeguro('vbscript:msgbox(1)')).toBeUndefined()
  })

  it('rechaza vacío, null e inválidos', () => {
    expect(hrefSeguro('')).toBeUndefined()
    expect(hrefSeguro(null)).toBeUndefined()
    expect(hrefSeguro(undefined)).toBeUndefined()
  })
})
