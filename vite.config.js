import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    port: 3000,
    open: true
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          'pdfcpu-wasm': ['pdfcpu-wasm']
        }
      }
    }
  },
  optimizeDeps: {
    exclude: ['pdfcpu-wasm']
  }
})