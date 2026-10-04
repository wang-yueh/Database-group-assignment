import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  base: '/Health-Management-System/',
  plugins: [vue()],
  server: {
    port: 3003,
  },
})