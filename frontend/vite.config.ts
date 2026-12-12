import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig(({mode})=>({
  base:mode==='pages'?'./':'/',
  worker:{format:'es'},
  plugins: [react()],
  resolve: {
    alias: {
      buffer: path.resolve(__dirname,'node_modules/buffer/index.js'),
      '@shared': path.resolve(__dirname, '../shared'),
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true,
      },
      '/assets': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: mode==='pages'?'../docs':'dist',
    emptyOutDir: true,
    rollupOptions: {
      output: {manualChunks(id) {if (id.endsWith('/data/wikiLinks.json')) return 'wiki-index';}},
    },
  },
}));
