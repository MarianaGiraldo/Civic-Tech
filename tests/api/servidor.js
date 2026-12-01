// Sirve las funciones de api/ en un puerto local con el mismo adaptador que usa `npm run dev`.
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll } from 'vitest';
import { crearMiddleware } from '../../scripts/api-local.js';
import { db } from '../../api/_lib/db.js';

const raiz = process.cwd();

/** Levanta la API para el archivo de pruebas y devuelve `pedir(ruta, opciones)`. */
export function usarApi() {
  const servidor = createServer(
    crearMiddleware(raiz, (ruta) => import(pathToFileURL(raiz + ruta).href)),
  );
  let base;

  beforeAll(async () => {
    await new Promise((listo) => servidor.listen(0, '127.0.0.1', listo));
    base = `http://127.0.0.1:${servidor.address().port}`;
  });

  afterAll(async () => {
    await new Promise((listo) => servidor.close(listo));
    await db().end();
  });

  return async function pedir(ruta, { metodo = 'GET', token, cuerpo } = {}) {
    const headers = {};
    if (token) headers.authorization = `Bearer ${token}`;
    if (cuerpo !== undefined) headers['content-type'] = 'application/json';
    const respuesta = await fetch(`${base}/api/v1${ruta}`, {
      method: metodo,
      headers,
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
    const texto = await respuesta.text();
    return { status: respuesta.status, cuerpo: texto ? JSON.parse(texto) : null };
  };
}

/** Crea un dispositivo por la API y devuelve su token. */
export async function nuevoToken(pedir, plataforma = 'android') {
  const { cuerpo } = await pedir('/dispositivos', { metodo: 'POST', cuerpo: { plataforma } });
  return cuerpo.token;
}
