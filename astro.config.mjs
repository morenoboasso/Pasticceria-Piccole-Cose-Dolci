// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://piccole-cose-dolci.it',
  // genera /salato.html, /torte.html… come il sito originale (URL e SEO invariati)
  build: { format: 'file' },
});
