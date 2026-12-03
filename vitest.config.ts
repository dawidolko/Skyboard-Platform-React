/*
 * Vitest configuration for Skyboard unit tests (CSV parser, METAR and TAF readers, i18n).
 */
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts', 'tests/**/*.test.mjs'],
    environment: 'node',
  },
});
