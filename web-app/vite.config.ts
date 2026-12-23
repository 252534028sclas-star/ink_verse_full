import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    allowedHosts: true,
    proxy: {
      '/inkverse': {
        target: process.env.VITE_PHP_TARGET || 'http://127.0.0.1:80',
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
