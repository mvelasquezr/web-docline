import { describe, it } from 'vitest'

// tokenStore fue eliminado en la migración a autenticación por HttpOnly cookies.
// Los tokens ya no se almacenan en localStorage; el servidor los gestiona vía cookies.
describe('tokenStore', () => {
  it.todo('migrado a HttpOnly cookies — ver api.ts')
})
