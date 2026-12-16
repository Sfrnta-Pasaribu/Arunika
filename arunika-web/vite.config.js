import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Development: aplikasi di http://localhost:5173, request /api diteruskan ke Laravel.
// Build: hasil ditaruh di ../arunika/public/app dan dilayani langsung oleh Laravel,
// sehingga frontend dan API berada di satu domain (tanpa CORS).
export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss()],
  base: command === 'build' ? '/app/' : '/',
  build: {
    outDir: '../arunika/public/app',
    emptyOutDir: true,
  },
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:8000',
    },
  },
}))
