import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  base: '/web-final-work/',
  plugins: [vue()],
  server: {
    port: 3003,
  },
})