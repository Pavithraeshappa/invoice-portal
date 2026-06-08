import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Proxy all /api/* requests to Apache/XAMPP on port 80
      '/api': {
        target: 'http://localhost',
        changeOrigin: true,
        // Map /api/auth/login  →  http://localhost/invoice-portal/backend/api/auth/login.php
        rewrite: (path) => path.replace(/^\/api/, '/invoice-portal/backend/api'),
      },
    },
  },
})
