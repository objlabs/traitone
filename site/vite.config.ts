import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [react()],
  optimizeDeps: { include: ['react', 'react/jsx-dev-runtime', 'react-dom/client'] },
  server: { host: '127.0.0.1', fs: { allow: ['..'] } },
  build: { outDir: '../dist-site', emptyOutDir: true, rollupOptions: { input: ['site/index.html', 'site/theme.html'] } },
});
