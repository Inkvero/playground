import { readFileSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { sitePlugin } from './build/site-plugin';

// `vite preview` serves the same security headers as Vercel (the catch-all entry of vercel.json), so the
// Content-Security-Policy is exercised locally before a deploy.
const vercel = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8')) as {
  headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
};
const headers = Object.fromEntries(
  vercel.headers.filter((h) => h.source === '/(.*)').flatMap((h) => h.headers.map(({ key, value }) => [key, value])),
);

export default defineConfig({
  plugins: [react(), tailwindcss(), sitePlugin()],
  preview: { headers },
  build: {
    target: 'es2022',
    // the editor chunk is large by nature; it is loaded only on /editor
    chunkSizeWarningLimit: 1200,
  },
  test: {
    environment: 'jsdom',
    include: ['test/**/*.test.{ts,tsx}'],
    setupFiles: ['test/setup.ts'],
  },
});
