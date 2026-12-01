/*
 * Vite configuration for Skyboard: React 19 SPA emitted into dist/ for GitHub Pages.
 */
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
