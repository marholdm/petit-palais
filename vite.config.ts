import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { pagesDeTexte } from './scripts/pages-vite.ts';

// `npm run build` : site classique dans dist/, avec une page de texte par son
// `npm run build:single` : une seule page HTML autonome dans dist-single/
const seule = !!process.env.SINGLE;
export default defineConfig({
  base: './',
  plugins: seule ? [viteSingleFile()] : [pagesDeTexte()],
  // La page autonome n'a pas les pages de texte à côté d'elle : ses liens mènent au site.
  define: { 'import.meta.env.RACINE': JSON.stringify(seule ? 'https://palais.marhold.fr/' : './') },
  build: { target: 'es2022', chunkSizeWarningLimit: 1500 },
});
