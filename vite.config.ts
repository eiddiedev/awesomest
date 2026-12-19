import { defineConfig } from 'vite'
import { socialApi } from './scripts/social-api.ts'

export default defineConfig({
  base: './',
  plugins: [socialApi()],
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
