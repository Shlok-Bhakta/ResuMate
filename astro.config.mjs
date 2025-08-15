// @ts-check
import { defineConfig } from 'astro/config';

import svelte from '@astrojs/svelte';

import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  integrations: [svelte()],

  site: 'https://shlok-bhakta.github.io',
  base: '/ResuMate',
  outDir: './docs',
  build: {
    assets: 'assets'
  },
  vite: {
    plugins: [tailwindcss()],
    define: {
      __ENABLE_CARTA_SSR_HIGHLIGHTER__: false
    },
    build: {
      rollupOptions: {
        output: {
          assetFileNames: 'assets/[name].[ext]',
          chunkFileNames: 'assets/[name].[hash].js',
          entryFileNames: 'assets/[name].[hash].js'
        }
      }
    }
  }
});