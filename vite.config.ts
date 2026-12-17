import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  build: {
    // three.js memang besar; sisanya dipecah lewat import dinamis.
    chunkSizeWarningLimit: 1500,
  },
})
