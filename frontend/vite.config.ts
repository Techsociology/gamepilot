import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import pkg from './package.json'

export default defineConfig({
  plugins: [react()],
  build: { outDir: 'dist' },
  // Single source for app version.
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  server: {
    // Allow access from other LAN devices.
    host: '0.0.0.0',
    // Shared frontend and backend code.
    fs: { allow: ['..'] },
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
        // Forward client IP for login rate limits.
        xfwd: true,
      },
    },
  },
})
