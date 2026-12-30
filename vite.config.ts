import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Relative addresses, because GitHub Pages serves the game from /mistwood/ instead of the root.
  base: './',
  plugins: [react()],
})
