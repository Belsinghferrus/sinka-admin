import process from 'node:process';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig(({ mode, isPreview }) => {
  if (!isPreview && !loadEnv(mode, process.cwd()).VITE_API_BASE_URL?.trim()) {
    throw new Error(`Set VITE_API_BASE_URL in .env.${mode}.local or in the build environment.`);
  }

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5174,
      strictPort: true,
      open: false,
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom', 'react-router-dom'],
          },
        },
      },
    },
  };
});
