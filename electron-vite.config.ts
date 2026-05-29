import path from 'node:path'
import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  main: {
    build: {
      outDir: 'out/main',
      rollupOptions: {
        external: ['better-sqlite3'],
      },
    },
    resolve: {
      alias: {
        '@owsso/studio-types': path.resolve(__dirname, 'packages/studio-types/src/index.ts'),
        '@owsso/tracker-io': path.resolve(__dirname, 'packages/tracker-io/src/index.ts'),
      },
    },
  },
  preload: {
    build: {
      outDir: 'out/preload',
    },
  },
  renderer: {
    plugins: [react()],
    build: {
      outDir: 'out/renderer',
    },
    resolve: {
      alias: {
        '@owsso/studio-types': path.resolve(__dirname, 'packages/studio-types/src/index.ts'),
      },
    },
  },
})
