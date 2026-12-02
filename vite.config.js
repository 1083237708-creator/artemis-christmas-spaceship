import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    // Spark packages its WebAssembly decoder with the renderer. Keep that payload cacheable.
    chunkSizeWarningLimit: 3000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/@sparkjsdev/spark/')) return 'spark';
          if (id.includes('/node_modules/three/')) return 'three';
        },
      },
    },
  },
});
