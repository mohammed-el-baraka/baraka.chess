import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Supports GitHub Pages project sites (e.g. /baraka.chess/), user sites (/), and local dev (./)
// Set VITE_BASE_PATH="/baraka.chess/" in CI or .env to pin the base path.
const base = process.env.VITE_BASE_PATH || './';

export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          chess: ['chess.js', '@lichess-org/chessground'],
          vendor: ['react', 'react-dom', 'lucide-react'],
        },
      },
    },
  },
});
