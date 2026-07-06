import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      // 개발 시 /api → FastAPI(8000)로 프록시 (CORS·베이스 URL 단순화)
      '/api': 'http://localhost:8000',
    },
  },
})
