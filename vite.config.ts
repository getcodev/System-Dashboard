import path from 'path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
    }),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (id.includes('recharts') || id.includes('d3-')) {
            return 'vendor-recharts'
          }
          if (id.includes('radix-ui') || id.includes('@radix-ui')) {
            return 'vendor-radix'
          }
          if (id.includes('@tanstack')) {
            return 'vendor-tanstack'
          }
          return undefined
        },
      },
    },
  },
  server: {
    port: 5285,
    host: true,
  },
})
