import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'electron-vite'
import type { Plugin } from 'vite'

const alias = { '@shared': resolve(__dirname, 'src/shared') }

/** Strict CSP for the packaged UI. Dev is exempt because Vite's hot reload needs inline scripts. */
const contentSecurityPolicy: Plugin = {
  name: 'zypher-csp',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      injectTo: 'head-prepend',
      attrs: {
        'http-equiv': 'Content-Security-Policy',
        content:
          "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: http: https:; base-uri 'none'; form-action 'none'"
      }
    }
  ]
}

export default defineConfig({
  main: {
    resolve: { alias },
    build: { lib: { entry: resolve(__dirname, 'src/main/index.ts') } }
  },
  preload: {
    resolve: { alias },
    build: { lib: { entry: resolve(__dirname, 'src/preload/index.ts') } }
  },
  renderer: {
    root: resolve(__dirname, 'src/renderer'),
    resolve: { alias },
    build: { rollupOptions: { input: resolve(__dirname, 'src/renderer/index.html') } },
    plugins: [react(), tailwindcss(), contentSecurityPolicy]
  }
})
