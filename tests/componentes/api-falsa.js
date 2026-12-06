// API falsa para las pruebas de componentes: reemplaza fetch y responde según método y ruta.
import { vi } from 'vitest';

export const AVISO = {
  version: 'v-prueba',
  resumen: 'Guardamos tu zona aproximada y la puedes borrar',
  secciones: [
    { titulo: 'Responsable de los datos', texto: '[PENDIENTE: responsable]' },
    { titulo: 'Para qué usamos tus datos', texto: 'Finalidad.' },
    { titulo: 'Tus derechos', texto: 'Derechos.' },
    { titulo: 'Consultas y reclamos', texto: '[PENDIENTE: canal]' },
  ],
};

export const CATEGORIAS = [
  { id: 1, codigo: 'accidente_transito', nombre: 'Accidente de tránsito', icono: 'auto', muestra_123: false },
  { id: 2, codigo: 'seguridad', nombre: 'Seguridad', icono: 'escudo-alerta', muestra_123: false },
  { id: 3, codigo: 'infraestructura', nombre: 'Infraestructura', icono: 'cono', muestra_123: false },
  { id: 4, codigo: 'emergencia_medica', nombre: 'Emergencia médica', icono: 'corazon-pulso', muestra_123: true },
  { id: 5, codigo: 'incendio', nombre: 'Incendio', icono: 'llama', muestra_123: true },
];

/**
 * `rutas` es { 'GET /categorias': (cuerpo, url) => [status, json] | json }. Las rutas sin
 * respuesta programada responden 404. Devuelve `llamadas` con { metodo, ruta, cuerpo }.
 */
export function usarApiFalsa(rutas = {}) {
  localStorage.setItem('civic-tech.token', 'token-de-prueba');
  const todas = {
    'GET /aviso-privacidad/vigente': () => AVISO,
    'GET /categorias': () => CATEGORIAS,
    'POST /consentimientos': (cuerpo) => [201, { id: 'c1', ...cuerpo, creado_en: new Date().toISOString() }],
    ...rutas,
  };
  const llamadas = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (entrada, opciones = {}) => {
      const url = new URL(entrada, 'http://localhost');
      const metodo = opciones.method ?? 'GET';
      const ruta = url.pathname.replace(/^\/api\/v1/, '');
      const cuerpo = opciones.body ? JSON.parse(opciones.body) : undefined;
      llamadas.push({ metodo, ruta, cuerpo, url });
      const clave = Object.keys(todas).find((k) => {
        const [m, patron] = k.split(' ');
        return m === metodo && new RegExp(`^${patron.replace(/:[a-z_]+/g, '[^/]+')}$`).test(ruta);
      });
      let resultado = clave ? await todas[clave](cuerpo, url) : [404, { error: 'No existe' }];
      const esTupla = Array.isArray(resultado) && resultado.length === 2 && typeof resultado[0] === 'number';
      if (!esTupla) resultado = [200, resultado];
      const [status, json] = resultado;
      return new Response(status === 204 ? null : JSON.stringify(json), {
        status,
        headers: { 'content-type': 'application/json' },
      });
    }),
  );
  return llamadas;
}

/** Marca el consentimiento como ya aceptado en este navegador falso. */
export function conConsentimientoAceptado() {
  localStorage.setItem('civic-tech.consentimiento', AVISO.version);
}
