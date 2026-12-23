import { defineConfig } from 'vite';

// Builds into ../fx/: two small entries, their effects, and one three.js chunk they share.
export default defineConfig({
  build: {
    target: 'es2022',
    outDir: '../fx',
    emptyOutDir: true,
    lib: {
      entry: { weather: 'src/weather.ts', portrait: 'src/portrait.ts' },
      formats: ['es'],
      fileName: (_format, name) => `${name}.js`,
    },
    rolldownOptions: {
      output: {
        chunkFileNames: '[name].js',
        codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three/ }] },
      },
    },
    chunkSizeWarningLimit: 1200,
  },
});
