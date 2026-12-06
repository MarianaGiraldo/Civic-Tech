// Levanta Postgres con PostGIS en Docker, crea una base vacía y le aplica las migraciones
// de supabase/migrations en orden, como lo hace `npx supabase db push`.
// Con PRUEBAS_SIN_DOCKER=1 no toca Docker: usa el Postgres con PostGIS que ya responde
// en la DATABASE_URL de .env.test (por ejemplo, uno instalado en la máquina).
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { setTimeout as esperar } from 'node:timers/promises';
import { parse } from 'dotenv';
import postgres from 'postgres';

const CONTENEDOR = 'civic-tech-pruebas-db';
const IMAGEN = 'postgis/postgis:17-3.5';
const MIGRACIONES = 'supabase/migrations';

export default async function () {
  const { DATABASE_URL } = parse(readFileSync('.env.test'));
  const url = new URL(DATABASE_URL);
  const nombreBase = url.pathname.slice(1);

  const sinDocker = process.env.PRUEBAS_SIN_DOCKER === '1';
  if (!sinDocker) levantarContenedor(url.port);
  const admin = await conectarCuandoEsteLista(DATABASE_URL.replace(url.pathname, '/postgres'));
  await admin.unsafe(`drop database if exists ${nombreBase} with (force)`);
  await admin.unsafe(`create database ${nombreBase} template template0`);
  // Supabase tiene el esquema extensions en el search_path; aquí lo imitamos.
  await admin.unsafe(`alter database ${nombreBase} set search_path = "$user", public, extensions`);
  // Roles de la Data API de Supabase, para probar que las migraciones les quitan permisos.
  // Son del clúster, no de la base: se crean una vez y se dejan.
  for (const rol of ['anon', 'authenticated']) {
    await admin.unsafe(`do $$ begin create role ${rol} nologin; exception when duplicate_object then null; end $$`);
  }
  await admin.end();

  const sql = postgres(DATABASE_URL, { onnotice: () => {} });
  for (const archivo of readdirSync(MIGRACIONES).filter((a) => a.endsWith('.sql')).sort()) {
    await sql.unsafe(readFileSync(`${MIGRACIONES}/${archivo}`, 'utf8'));
  }
  await sql.end();

  if (!sinDocker) return () => execFileSync('docker', ['stop', CONTENEDOR]);
}

function levantarContenedor(puerto) {
  const corriendo = execFileSync('docker', ['ps', '-q', '-f', `name=^${CONTENEDOR}$`]).toString().trim();
  if (corriendo) return;
  execFileSync('docker', [
    'run', '-d', '--rm', '--name', CONTENEDOR,
    '-e', 'POSTGRES_PASSWORD=postgres',
    '-p', `127.0.0.1:${puerto}:5432`,
    IMAGEN,
  ]);
}

async function conectarCuandoEsteLista(url) {
  for (let intento = 0; intento < 60; intento++) {
    const sql = postgres(url, { onnotice: () => {}, connect_timeout: 2 });
    try {
      await sql`select 1`;
      return sql;
    } catch {
      await sql.end();
      await esperar(500);
    }
  }
  throw new Error(`Postgres de pruebas no respondió en ${new URL(url).host}`);
}
