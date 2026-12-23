import { defineConfig } from 'vite';

// Builds into ../snow/: a small entry, plus a three.js chunk that is only fetched in season.
export default defineConfig({
  build: {
    target: 'es2022',
    outDir: '../snow',
    emptyOutDir: true,
    lib: { entry: 'src/snow.ts', formats: ['es'], fileName: () => 'snow.js' },
    rollupOptions: { output: { chunkFileNames: '[name].js' } },
    chunkSizeWarningLimit: 1200,
  },
});
