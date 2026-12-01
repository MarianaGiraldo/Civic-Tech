// Ejecuta las funciones de api/ fuera de Vercel: en `npm run dev` (plugin de Vite) y en las pruebas.
// Cada función exporta GET/POST/PUT/DELETE con Request y Response estándar, igual que en Vercel.
import { existsSync } from 'node:fs';
import { loadEnv } from 'vite';
import { json } from '../api/_lib/http.js';

const RUTA = /^\/api\/v1\/([a-z-]+)\/?$/;

/**
 * Middleware de Node (req, res, next) que despacha /api/v1/<recurso> a api/v1/<recurso>.js.
 * `importar(ruta)` carga el módulo; la ruta empieza con "/" relativa a `raiz`.
 */
export function crearMiddleware(raiz, importar) {
  return async (req, res, next) => {
    const url = new URL(req.url, `http://${req.headers.host ?? 'localhost'}`);
    const coincidencia = RUTA.exec(url.pathname);
    const noExiste = () => responder(res, json(404, { error: 'No existe' }));
    if (!coincidencia) return next ? next() : noExiste();

    const ruta = `/api/v1/${coincidencia[1]}.js`;
    if (!existsSync(raiz + ruta)) return noExiste();

    try {
      const manejador = (await importar(ruta))[req.method];
      if (!manejador) return responder(res, json(405, { error: 'Método no permitido' }));
      responder(res, await manejador(await aRequest(req, url)));
    } catch (error) {
      console.error(error);
      responder(res, json(500, { error: 'Error interno' }));
    }
  };
}

/** Plugin de Vite que monta la API en el servidor de desarrollo. */
export function apiLocal() {
  return {
    name: 'api-local',
    configureServer(server) {
      // Vite solo expone al cliente las variables VITE_*; la API necesita todas las del .env.
      Object.assign(process.env, loadEnv(server.config.mode, server.config.root, ''));
      server.middlewares.use(crearMiddleware(server.config.root, (ruta) => server.ssrLoadModule(ruta)));
    },
  };
}

async function aRequest(req, url) {
  const headers = new Headers();
  for (const [nombre, valor] of Object.entries(req.headers)) {
    if (valor !== undefined) headers.set(nombre, Array.isArray(valor) ? valor.join(', ') : valor);
  }
  const conCuerpo = !['GET', 'HEAD'].includes(req.method);
  const partes = [];
  if (conCuerpo) for await (const parte of req) partes.push(parte);
  return new Request(url, { method: req.method, headers, body: conCuerpo ? Buffer.concat(partes) : undefined });
}

async function responder(res, respuesta) {
  res.writeHead(respuesta.status, Object.fromEntries(respuesta.headers));
  res.end(Buffer.from(await respuesta.arrayBuffer()));
}
