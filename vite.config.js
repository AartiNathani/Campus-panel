import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  // Default: use production server as backend in dev (avoids CORS).
  // If you want local XAMPP backend, set: VITE_PROXY_TARGET=http://localhost
  const proxyTarget = env.VITE_PROXY_TARGET || 'https://jobsahi.com';

  return {
    plugins: [react()],
    server: {
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
          secure: proxyTarget.startsWith('https://'),
        },
      },
    },
  };
});