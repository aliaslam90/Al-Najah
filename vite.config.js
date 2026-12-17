import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import fs from 'node:fs';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const pages = ['index', 'about', 'services', 'technology', 'education', 'cases', 'case-study', 'faq', 'contact'];

/** Copy the admin's .htaccess into dist/admin (Vite skips dotfiles outside public/). */
function copyAdminHtaccess() {
  return {
    name: 'copy-admin-htaccess',
    closeBundle() {
      const src = resolve(import.meta.dirname, 'admin/.htaccess');
      const dir = resolve(import.meta.dirname, 'dist/admin');
      if (fs.existsSync(src) && fs.existsSync(dir)) fs.copyFileSync(src, resolve(dir, '.htaccess'));
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), copyAdminHtaccess()],
  resolve: { alias: { '@': resolve(import.meta.dirname, 'src') } },
  build: {
    target: 'es2022',
    rollupOptions: {
      input: {
        ...Object.fromEntries(pages.map(name => [name, resolve(import.meta.dirname, `${name}.html`)])),
        admin: resolve(import.meta.dirname, 'admin/index.html'),
      },
    },
  },
  server: {
    // Local CMS (npm run cms:dev). The Host header is kept so the CMS's same-origin check passes.
    proxy: {
      '/cms': { target: 'http://127.0.0.1:8090' },
      '/content': { target: 'http://127.0.0.1:8090' },
      '/uploads': { target: 'http://127.0.0.1:8090' },
    },
  },
});
