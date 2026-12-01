/*
 * Vitest configuration for Skyboard unit tests (CSV parser, METAR parser, Hono Worker, i18n).
 */
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts', 'tests/**/*.test.mjs'],
    environment: 'node',
  },
});
