import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: '/tekniska_verken_sankey/',
  plugins: [react()],
  build: {
    sourcemap: false,
    target: 'es2022',
  },
})
