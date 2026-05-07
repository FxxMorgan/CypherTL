import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import tailwindcss from '@tailwindcss/vite'
import { visualizer } from "rollup-plugin-visualizer";
import path from "path";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), visualizer({ open: true })],
  resolve: {
    alias: [
      { find: /^refractor.*/, replacement: path.resolve(__dirname, './src/utils/mock-refractor.js') }
    ],
  },
  server: {
    // Asegura que HMR funcione en Docker
    hmr: {
      protocol: 'ws',
      host: 'localhost',
      port: 5173,
    },
    // Proxy local para API y uploads en dev
    proxy: {
      '/v1': 'http://localhost:3001',
      '/uploads': 'http://localhost:3001',
    },
  },
})

