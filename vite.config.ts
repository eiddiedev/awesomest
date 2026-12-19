import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  resolve: {
    dedupe: ['three'],
  },
  build: {
    target: 'esnext',
    // three/webgpu bundles both WebGPU and WebGL 2 fallback backends.
    chunkSizeWarningLimit: 1100,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'three', test: /node_modules[\\/]three[\\/]/ }],
        },
      },
    },
  },
})
