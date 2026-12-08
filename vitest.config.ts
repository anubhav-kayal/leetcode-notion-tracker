import { defineConfig } from 'vitest/config'

// Kept separate from vite.config.ts so the CRX plugin doesn't run during tests.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // External (exFAT) drives create AppleDouble "._*" copies of every file.
    exclude: ['**/node_modules/**', '**/._*'],
  },
})
