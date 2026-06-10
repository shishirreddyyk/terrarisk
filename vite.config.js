import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development, the React dev server (Vite) runs on 5173 and the API runs on
// 8787. We proxy any /api request to the Express server so the frontend can call
// the backend with same-origin relative URLs (no CORS, mirrors production).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:8787',
    },
  },
});
