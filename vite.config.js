import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { apiLocal } from './scripts/api-local.js';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // Service worker propio (src/sw.js) porque el push lo necesita (#3).
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      // Íconos provisionales. Los colores son accion/primaria y fondo/base de tokens.css.
      manifest: {
        name: 'Civic Tech · Alertas vecinales',
        short_name: 'Civic Tech',
        description: 'Reporta un incidente y avisa a tus vecinos cercanos.',
        lang: 'es-CO',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        theme_color: '#0a5ca8',
        background_color: '#ffffff',
        icons: [
          { src: '/icons/icono-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
          { src: '/icons/icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
    }),
    apiLocal(),
  ],
});
