import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
  test: {
    globals: true,
    environment: 'happy-dom',
    setupFiles: './src/test/setup.ts',
    // Playwright specs in e2e/ run under `npm run e2e`, not under Vitest
    exclude: ['**/node_modules/**', '**/dist/**', 'e2e/**'],
  },
})
