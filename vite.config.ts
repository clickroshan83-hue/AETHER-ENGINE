import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// GitHub Pages serves the site from https://<user>.github.io/AETHER-ENGINE/,
// so production builds use that base path. Override with VITE_BASE if you host elsewhere.
export default defineConfig(({ command }) => ({
  base: process.env.VITE_BASE ?? (command === 'build' ? '/AETHER-ENGINE/' : '/'),
  plugins: [react()],
  resolve: {
    // Make sure the app and the engine folder share ONE copy of Three.js / React.
    dedupe: ['three', 'react', 'react-dom'],
    alias: [
      { find: '@aether/shared', replacement: r('../../packages/shared/src/index.ts') },
      { find: '@aether/project-format', replacement: r('../../packages/project-format/src/index.ts') },
      { find: '@aether/engine', replacement: r('../../engine/index.ts') },
      { find: '@aether/ai-tools', replacement: r('../../ai/mcp-tools/index.ts') },
      { find: /^@\//, replacement: r('./src/') },
    ],
  },
  server: {
    host: true,
    port: 5173,
    // Allow importing the engine/packages/ai folders that live outside this app.
    fs: { allow: ['../..'] },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          react: ['react', 'react-dom'],
        },
      },
    },
  },
}));
