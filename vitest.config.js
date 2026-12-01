import { readFileSync } from 'node:fs';
import { parse } from 'dotenv';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    env: parse(readFileSync('.env.test')),
    globalSetup: 'tests/setup/base-de-datos.js',
    // Todas las pruebas comparten una base de datos.
    fileParallelism: false,
  },
});
