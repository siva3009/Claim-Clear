import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// "npm run build" makes the normal site in dist/.
// "npm run build -- --mode single" makes one HTML file you can open or share.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), tailwindcss(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  build: { outDir: mode === 'single' ? 'dist-single' : 'dist', chunkSizeWarningLimit: 1500, rolldownOptions: { output: { assetFileNames: f => f.names?.[0]?.startsWith('eng.trained') ? 'assets/[name][extname]' : 'assets/[name]-[hash][extname]' } } },
}));
