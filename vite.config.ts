import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
import { existsSync, readdirSync } from 'node:fs'

// Every folder in tools/ with an index.html is one page of the free tools site.
const toolPages = Object.fromEntries(
  readdirSync(resolve(import.meta.dirname, 'tools'), { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(resolve(import.meta.dirname, 'tools', d.name, 'index.html')))
    .map((d) => [`tools-${d.name}`, resolve(import.meta.dirname, 'tools', d.name, 'index.html')]),
)

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        business: resolve(import.meta.dirname, 'index.html'),
        professional: resolve(import.meta.dirname, 'professional.html'),
        tools: resolve(import.meta.dirname, 'tools/index.html'),
        ...toolPages,
      },
    },
  },
})
