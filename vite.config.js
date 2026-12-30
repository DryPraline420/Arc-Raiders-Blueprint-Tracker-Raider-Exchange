import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative asset URLs make this build work on Vercel and GitHub Pages project sites.
export default defineConfig({
  base: './',
  plugins: [react()],
})
