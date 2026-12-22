import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        // Serve /sky (as on Vercel) in dev and preview
        name: 'sky-route',
        configureServer(server) {
          server.middlewares.use((req, _res, next) => {
            if (req.url && /^\/sky\/?(\?.*)?$/.test(req.url)) req.url = req.url.replace(/^\/sky\/?/, '/sky.html');
            next();
          });
        },
        configurePreviewServer(server) {
          server.middlewares.use((req, _res, next) => {
            if (req.url && /^\/sky\/?(\?.*)?$/.test(req.url)) req.url = req.url.replace(/^\/sky\/?/, '/sky.html');
            next();
          });
        },
      },
    ],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          classic: path.resolve(__dirname, 'classic.html'),
          sky: path.resolve(__dirname, 'sky.html'),
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
