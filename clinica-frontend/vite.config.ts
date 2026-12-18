import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    tailwindcss(),
    react(),
  ],
  server: {
    host: 'localhost',
    port: 5173,
  },
  resolve: {
    dedupe: ['react', 'react-dom', 'react/jsx-runtime'],
  },
  optimizeDeps: {
    entries: ['src/**/*.{ts,tsx}'],
    include: [
      'react',
      'react-dom',
      'react/jsx-runtime',
      'lucide-react',
      '@fullcalendar/react', 
      '@fullcalendar/core', 
      '@fullcalendar/daygrid', 
      '@fullcalendar/timegrid', 
      '@fullcalendar/interaction'
    ]
  }
})

