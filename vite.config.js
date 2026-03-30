import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: ["further-participate-neither-therapeutic.trycloudflare.com", "ultram-calculator-ping-through.trycloudflare.com"],
    proxy: {
      '/proxy': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true
      },
    }
  }
})


