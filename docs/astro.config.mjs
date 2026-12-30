import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://nacrejs.github.io',
  base: '/nacre',
  srcDir: './site',
  publicDir: './public',
  outDir: './dist',
  trailingSlash: 'ignore',
  build: {
    format: 'file',
    assets: '_astro',
  },
  vite: {
    server: {
      fs: {
        allow: ['..'],
      },
    },
  },
});
