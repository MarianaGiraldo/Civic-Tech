// Ejecuta las funciones de api/ fuera de Vercel: en `npm run dev` (plugin de Vite) y en las pruebas.
// Cada función exporta GET/POST/PUT/DELETE con Request y Response estándar, igual que en Vercel.
import { existsSync, readdirSync, statSync } from 'node:fs';
import { loadEnv } from 'vite';
import { json } from '../api/_lib/http.js';

const PREFIJO = '/api/v1';

/**
 * Busca el archivo de api/v1 que atiende `pathname`, con las reglas de archivos de Vercel:
 * `a/b` → `api/v1/a/b.js` o `api/v1/a/b/index.js`; un segmento `[id]` (carpeta o archivo)
 * acepta cualquier valor; lo estático gana sobre lo dinámico. Devuelve la ruta del módulo
 * relativa a `raiz` (empieza con "/") o null si ningún archivo coincide.
 */
export function resolverRuta(raiz, pathname) {
  if (pathname !== PREFIJO && !pathname.startsWith(`${PREFIJO}/`)) return null;
  const segmentos = pathname.slice(PREFIJO.length).split('/').filter(Boolean);
  // Vercel no publica lo que empieza con "_" o "."; tampoco se aceptan segmentos con "..".
  if (segmentos.length === 0 || segmentos.some((s) => /^[_.]/.test(s) || s.includes('..'))) return null;
  return buscar(raiz, PREFIJO, segmentos);
}

function buscar(raiz, carpeta, [segmento, ...resto]) {
  const final = resto.length === 0;
  for (const nombre of candidatos(raiz + carpeta, segmento)) {
    const ruta = `${carpeta}/${nombre}`;
    if (final) {
      if (esArchivo(`${raiz}${ruta}.js`)) return `${ruta}.js`;
      if (esArchivo(`${raiz}${ruta}/index.js`)) return `${ruta}/index.js`;
    } else if (esCarpeta(raiz + ruta)) {
      const encontrada = buscar(raiz, ruta, resto);
      if (encontrada) return encontrada;
    }
  }
  return null;
}

/** El nombre literal primero y después los segmentos dinámicos `[x]` de la carpeta. */
function candidatos(carpeta, segmento) {
  if (!esCarpeta(carpeta)) return [];
  const dinamicos = new Set(
    readdirSync(carpeta)
      .map((nombre) => nombre.replace(/\.js$/, ''))
      .filter((nombre) => /^\[[a-z_][a-z0-9_]*\]$/i.test(nombre)),
  );
  return [segmento, ...[...dinamicos].sort()];
}

const esArchivo = (ruta) => existsSync(ruta) && statSync(ruta).isFile();
const esCarpeta = (ruta) => existsSync(ruta) && statSync(ruta).isDirectory();

/**
 * Middleware de Node (req, res, next) que despacha /api/v1/... al archivo de api/v1 que
 * corresponde según `resolverRuta`. Los parámetros como `[id]` los lee cada manejador de la
 * URL del Request, igual que en Vercel. `importar(ruta)` carga el módulo.
 */
export function crearMiddleware(raiz, importar) {
  return async (req, res, next) => {
    const url = new URL(req.url, `http://${req.headers.host ?? 'localhost'}`);
    const noExiste = () => responder(res, json(404, { error: 'No existe' }));
    if (!url.pathname.startsWith(`${PREFIJO}/`)) return next ? next() : noExiste();

    const ruta = resolverRuta(raiz, url.pathname.replace(/\/$/, ''));
    if (!ruta) return noExiste();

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
