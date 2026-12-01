import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false, // registered manually in src/services/pwaService.js
      includeAssets: ['favicon.svg', 'apple-touch-icon-180x180.png', 'offline.html'],
      manifest: {
        name: 'ToolShed — Neighbour Tool Rental',
        short_name: 'ToolShed',
        description: 'Rent drills, saws, ladders and more from your neighbours for your home projects.',
        theme_color: '#1f6f5c',
        background_color: '#f6f4ef',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        scope: '/',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // App shell: JS/CSS/HTML/fonts/icons are precached at install time.
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        // Tool illustrations are NOT precached — they use a runtime cache-first strategy.
        globIgnores: ['img/tools/**'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/__/, /\/offline\.html$/],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // Cache-first: tool images rarely change.
            urlPattern: ({ url }) => url.pathname.startsWith('/img/tools/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'tool-images',
              expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Stale-while-revalidate for Google Fonts stylesheets.
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts-css' },
          },
          {
            // Cache-first for the font files themselves.
            urlPattern: ({ url }) => url.origin === 'https://fonts.gstatic.com',
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-files',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  build: {
    chunkSizeWarningLimit: 900,
  },
});
