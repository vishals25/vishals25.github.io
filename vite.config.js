import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import profile from './src/data/profile.json' with { type: 'json' }

// Base path: '/' for a user site (vishals25.github.io) or a custom domain,
// '/<repo>/' for a project site. The deploy workflow sets BASE_PATH from the
// repository name; locally it defaults to '/'.
const base = (process.env.BASE_PATH || '/').replace(/\/?$/, '/')

// The hero headline doubles as the search and share description (%VITE_DESCRIPTION% in index.html)
process.env.VITE_DESCRIPTION = profile.headline.replaceAll('"', '&quot;')

// https://vite.dev/config/
export default defineConfig({
  base,
  plugins: [react()],
})
