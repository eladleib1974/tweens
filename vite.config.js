import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0', // מאפשר גישה מרשת מקומית
    port: 5173,
  },
})

