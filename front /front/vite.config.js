// vite.config.js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // LIGNE MAGIQUE QUI RÉSOUT L’ERREUR À 100 %
      'react-map-gl': 'react-map-gl/dist/es5/index.js'
    }
  },
  optimizeDeps: {
    include: ['react-map-gl', 'maplibre-gl']
  }
})
