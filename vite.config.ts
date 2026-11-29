import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// base relative : le site fonctionne tel quel sous https://<compte>.github.io/<dépôt>/
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
});
