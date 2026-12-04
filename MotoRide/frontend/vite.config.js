import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolveApiBaseUrl } from './src/services/api-config.js'

const projectRoot = dirname(fileURLToPath(import.meta.url))

export default defineConfig(({ command, mode }) => {
  if (command === 'build') {
    const env = loadEnv(mode, projectRoot, '')
    resolveApiBaseUrl(env.VITE_API_BASE_URL, true)
  }

  return {
    plugins: [react()],
    server: {
      host: '127.0.0.1',
      port: 5174,
      strictPort: true,
    },
    preview: {
      host: '127.0.0.1',
      port: 5174,
      strictPort: true,
    },
  }
})
