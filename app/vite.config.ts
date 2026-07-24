import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy: {
      // AMFI's NAV feed has no CORS headers, so the browser can't fetch it
      // directly. Proxy it through the dev server. In production this needs
      // an equivalent server-side proxy/edge function.
      '/api/amfi-nav': {
        target: 'https://portal.amfiindia.com',
        changeOrigin: true,
        rewrite: () => '/spages/NAVAll.txt',
      },
    },
  },
})
