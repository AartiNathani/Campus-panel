import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  // App is deployed under this sub-path on production.
  // In dev we keep `/` for convenience.
  const appBase = mode === 'production'
    ? (env.VITE_APP_BASE || '/campus_panel/campus_verification_panel/')
    : (env.VITE_APP_BASE || '/');

  // Always use production server as backend (no local/XAMPP).
  // Local dev uses `/api` which is proxied to jobsahi.com to avoid CORS.
  const proxyTarget = 'https://jobsahi.com';
  // const proxyTarget = 'https://magenta-buffalo-115920.hostingersite.com';

  return {
    plugins: [react()],
    base: appBase,
    server: {
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
          secure: true,
        },
      },
    },
  };
});