import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': resolve('src'), '@pack': resolve('../content') } },
  // In development, API calls go to the server on :8080.
  server: { proxy: { '/api': 'http://localhost:8080' } }
})
