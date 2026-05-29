import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@owsso/studio-types': path.resolve(__dirname, 'packages/studio-types/src/index.ts'),
      '@owsso/tracker-io': path.resolve(__dirname, 'packages/tracker-io/src/index.ts'),
    },
  },
  test: {
    include: ['packages/**/*.test.ts', 'tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    environment: 'node',
    environmentMatchGlobs: [['tests/**/*.test.tsx', 'jsdom']],
  },
})
