import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const apiOrigin = env.VITE_API_ORIGIN || 'https://smart-backend-d003.onrender.com';

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: apiOrigin,
          changeOrigin: true,
          secure: true,
        },
        '/socket.io': {
          target: apiOrigin,
          changeOrigin: true,
          secure: true,
          ws: true,
        },
      },
    },
  };
});
