import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const root = dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(root, 'index.html'),
        field: resolve(root, 'field/index.html'),
      },
      output: {
        // Libraries change rarely, so they get their own files and stay cached between releases.
        manualChunks(id: string) {
          if (!id.includes('node_modules')) return undefined
          if (/framer-motion|motion-dom|motion-utils/.test(id)) return 'motion'
          if (/react-router|@remix-run/.test(id)) return 'router'
          if (/lucide-react/.test(id)) return 'icons'
          if (/react-dom|\/react\/|scheduler/.test(id)) return 'react'
          return undefined
        },
      },
    },
  },
})
