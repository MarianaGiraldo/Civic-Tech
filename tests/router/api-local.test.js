// Router de scripts/api-local.js: mismas reglas de archivos que Vercel para api/v1.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { crearMiddleware, resolverRuta } from '../../scripts/api-local.js';

const raiz = mkdtempSync(join(tmpdir(), 'api-local-'));

// Cada manejador responde con su archivo y el id que lee de la URL, como haría en Vercel.
const manejador = (nombre) => `
import { parametroDeRuta } from '${pathToFileURL(join(process.cwd(), 'api/_lib/http.js')).href}';
export const GET = (request) => Response.json({ archivo: '${nombre}', id: parametroDeRuta(request, 'eventos') });
export const PUT = GET;
`;

const ARCHIVOS = [
  'api/v1/categorias.js',
  'api/v1/aviso-privacidad/vigente.js',
  'api/v1/alertas/suscripcion.js',
  'api/v1/eventos.js',
  'api/v1/eventos/[id].js',
  'api/v1/eventos/[id]/confirmacion.js',
  'api/v1/eventos/cercanos.js',
  'api/v1/push/index.js',
  'api/_lib/secreto.js',
];

beforeAll(() => {
  for (const archivo of ARCHIVOS) {
    mkdirSync(join(raiz, dirname(archivo)), { recursive: true });
    writeFileSync(join(raiz, archivo), manejador(archivo));
  }
});

afterAll(() => rmSync(raiz, { recursive: true, force: true }));

describe('resolverRuta', () => {
  it.each([
    ['/api/v1/categorias', '/api/v1/categorias.js'],
    ['/api/v1/aviso-privacidad/vigente', '/api/v1/aviso-privacidad/vigente.js'],
    ['/api/v1/alertas/suscripcion', '/api/v1/alertas/suscripcion.js'],
    ['/api/v1/eventos', '/api/v1/eventos.js'],
    ['/api/v1/eventos/123', '/api/v1/eventos/[id].js'],
    ['/api/v1/eventos/123/confirmacion', '/api/v1/eventos/[id]/confirmacion.js'],
    ['/api/v1/eventos/cercanos', '/api/v1/eventos/cercanos.js'],
    ['/api/v1/push', '/api/v1/push/index.js'],
  ])('%s → %s', (ruta, archivo) => {
    expect(resolverRuta(raiz, ruta)).toBe(archivo);
  });

  it.each([
    '/api/v1/no-existe',
    '/api/v1/eventos/123/otra-cosa',
    '/api/v1/aviso-privacidad',
    '/api/v1/../_lib/secreto',
    '/api/v1/_lib/secreto',
    '/api/v1',
    '/otra/cosa',
  ])('%s no coincide con ningún archivo', (ruta) => {
    expect(resolverRuta(raiz, ruta)).toBeNull();
  });
});

describe('crearMiddleware', () => {
  const servidor = createServer(crearMiddleware(raiz, (ruta) => import(pathToFileURL(raiz + ruta).href)));
  let base;

  beforeAll(async () => {
    await new Promise((listo) => servidor.listen(0, '127.0.0.1', listo));
    base = `http://127.0.0.1:${servidor.address().port}`;
  });

  afterAll(() => new Promise((listo) => servidor.close(listo)));

  it('despacha una ruta anidada con segmento dinámico y el manejador lee el id de la URL', async () => {
    const respuesta = await fetch(`${base}/api/v1/eventos/abc-123/confirmacion`, { method: 'PUT' });

    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual({ archivo: 'api/v1/eventos/[id]/confirmacion.js', id: 'abc-123' });
  });

  it('devuelve id null si el segmento tiene una codificación rota', async () => {
    const respuesta = await fetch(`${base}/api/v1/eventos/%E0`);

    expect(await respuesta.json()).toEqual({ archivo: 'api/v1/eventos/[id].js', id: null });
  });

  it('acepta la barra final', async () => {
    const respuesta = await fetch(`${base}/api/v1/aviso-privacidad/vigente/`);

    expect(await respuesta.json()).toMatchObject({ archivo: 'api/v1/aviso-privacidad/vigente.js' });
  });

  it('responde 404 si ningún archivo coincide y 405 si el método no existe', async () => {
    expect((await fetch(`${base}/api/v1/eventos/abc/otra`)).status).toBe(404);
    expect((await fetch(`${base}/api/v1/eventos/abc`, { method: 'DELETE' })).status).toBe(405);
  });
});
