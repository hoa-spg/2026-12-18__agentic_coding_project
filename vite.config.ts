import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { departuresApi } from './server/departures.ts';

export default defineConfig({
  plugins: [react(), departuresApi()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
