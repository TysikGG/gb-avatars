import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), mode === 'preview' && viteSingleFile()],
  server: {
    port: 3000,
    open: true
  }
}));
