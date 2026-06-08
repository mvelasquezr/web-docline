import path from 'node:path'
import { defineConfig } from 'vitest/config'

// Configuración de pruebas separada de vite.config.ts: evita el choque de
// tipos entre el vite que empaqueta vitest y el vite 8 del proyecto, y mantiene
// el resolver del alias "@" disponible en los tests.
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
})
