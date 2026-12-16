import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { '/api': process.env.API_URL ?? 'http://localhost:3000' },
  },
  test: {
    environment: 'jsdom',
    // Behind UTC, so a date that shifts by a day fails the tests.
    env: { TZ: 'America/Los_Angeles' },
    setupFiles: './src/test/setup.ts',
    unstubGlobals: true,
  },
})
