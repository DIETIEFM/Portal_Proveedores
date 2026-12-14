/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// La compilación (dist) se copia a la carpeta que el sitio de Lavadas sirve como portal
// (PortalProveedores:Carpeta). La API es la de Lavadas: mismo sitio, sin CORS.
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // Sin archivos incrustados como data: la política de seguridad del servidor solo permite el propio sitio.
    assetsInlineLimit: 0,
  },
  server: {
    // En desarrollo, Lavadas debe escuchar también en el puerto del portal (PortalProveedores:Puertos), por ejemplo 5227.
    proxy: { '/api': 'http://localhost:5227' },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/pruebas/preparacion.ts'],
  },
})
