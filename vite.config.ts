import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  server: {
    port: 3000,
    host: '0.0.0.0',
  },
  plugins: [react()],
  // API key removed from client bundle - now handled server-side in /api routes
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    }
  }
});
