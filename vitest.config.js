import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { parse } from 'dotenv';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      {
        // Seams 1 y 2 del #1: API HTTP y SQL contra Postgres con PostGIS.
        test: {
          name: 'api',
          environment: 'node',
          include: ['tests/**/*.test.js'],
          exclude: ['tests/componentes/**'],
          env: parse(readFileSync('.env.test')),
          globalSetup: 'tests/setup/base-de-datos.js',
          // Todas las pruebas comparten una base de datos.
          fileParallelism: false,
        },
      },
      {
        // Seams 3 y 4 del #1: páginas renderizadas con navegador falso (jsdom).
        plugins: [react()],
        test: {
          name: 'componentes',
          environment: 'jsdom',
          include: ['tests/componentes/**/*.test.{js,jsx}'],
          setupFiles: ['tests/setup/componentes.jsx'],
          css: { modules: { classNameStrategy: 'non-scoped' } },
        },
      },
    ],
  },
});
