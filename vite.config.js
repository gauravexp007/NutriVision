import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: false,
    allowedHosts: process.env.__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS
      ? process.env.__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS.split(',')
      : undefined,
  },
  build: {
    chunkSizeWarningLimit: 2000,
  },
})
