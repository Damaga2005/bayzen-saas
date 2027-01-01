import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { visualizer } from 'rollup-plugin-visualizer'
import { defineConfig } from 'vite'

// Relative asset paths so dist/index.html also works when opened as a local file.
// Build the all-in-one file with: npm run build:single
export default defineConfig(({ mode }) => {
  const single = mode === 'single'
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      ...(single ? [viteSingleFile()] : []),
      ...(mode === 'analyze' ? [visualizer({ filename: 'bundle-stats.html', open: false })] : []),
    ],
    build: single
      ? { assetsInlineLimit: 100000000, chunkSizeWarningLimit: 100000 }
      : undefined,
  }
})
