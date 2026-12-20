import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' so the build works under https://<user>.github.io/smart-last-mile/
export default defineConfig({ plugins: [react()], base: './' })
