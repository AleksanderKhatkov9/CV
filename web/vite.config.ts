import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // GitHub Pages: https://aleksanderkhatkov9.github.io/CV/
  base: process.env.GITHUB_PAGES === 'true' ? '/CV/' : '/',
})
