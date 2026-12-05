import { defineConfig } from 'vite';
// BASE_PATH is set by the GitHub Pages workflow (/shepard-storm-bell/).
// Locally and for other hosts the build stays relative so it works from any folder.
export default defineConfig({
  base: process.env.BASE_PATH || './',
  build: { target: 'es2020', chunkSizeWarningLimit: 2000 },
  server: { host: true },
});
