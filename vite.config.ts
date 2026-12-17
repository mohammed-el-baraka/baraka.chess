import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Supports GitHub Pages project sites (/repo-name/), user sites (/), and local dev (/)
// Override with VITE_BASE_PATH in CI or .env if needed.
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
