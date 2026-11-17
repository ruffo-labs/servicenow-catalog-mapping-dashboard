import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:8080', '/file': 'http://localhost:8080' } },
  test: { environment: 'jsdom', testTimeout: 120_000, include: ['tests/**/*.test.ts'] }
});
