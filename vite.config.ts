import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves the project at /let-them-go/. Dev, preview and build all
// use the same base so local URLs match production.
export default defineConfig({
  base: '/let-them-go/',
  plugins: [react()],
});
