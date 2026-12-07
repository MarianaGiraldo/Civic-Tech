// Cliente de /api/v1. Se encarga del token anónimo del dispositivo (ADR 0002):
// lo pide la primera vez, lo guarda y lo envía en Authorization: Bearer.
import { crearDispositivo } from './dispositivos.js';

const CLAVE_TOKEN = 'civic-tech.token';

/** Petición autenticada a /api/v1. Lanza un Error si la respuesta no es 2xx. */
export async function pedir(ruta, opciones = {}) {
  const respuesta = await conToken(ruta, opciones, await obtenerToken());
  // Token rechazado (por ejemplo, la base se recreó): se olvida para que el próximo intento pida uno nuevo.
  // No se reintenta solo, para no crear un dispositivo en cada carga si el servidor rechaza todos los tokens.
  if (respuesta.status === 401) localStorage.removeItem(CLAVE_TOKEN);
  return leer(respuesta);
}

/** Petición sin token. */
export async function pedirSinToken(ruta, opciones = {}) {
  return leer(await fetch(`/api/v1${ruta}`, opciones));
}

let tokenPendiente;

function obtenerToken() {
  const token = localStorage.getItem(CLAVE_TOKEN);
  if (token) return token;
  // Si varias peticiones arrancan a la vez, todas esperan el mismo dispositivo nuevo.
  tokenPendiente ??= crearDispositivo(plataforma())
    .then(({ token: nuevo }) => {
      localStorage.setItem(CLAVE_TOKEN, nuevo);
      return nuevo;
    })
    .finally(() => {
      tokenPendiente = undefined;
    });
  return tokenPendiente;
}

function conToken(ruta, opciones, token) {
  return fetch(`/api/v1${ruta}`, {
    ...opciones,
    headers: { ...opciones.headers, authorization: `Bearer ${token}` },
  });
}

async function leer(respuesta) {
  // Un error del servidor puede venir sin JSON (por ejemplo, el texto de FUNCTION_INVOCATION_FAILED de Vercel).
  // Si el JSON falla con una respuesta de error, igual se lanza con su código HTTP: así la PWA no lo
  // confunde con un fallo de red, que es el único caso sin `status` (pantalla 15, Sin conexión).
  let cuerpo = null;
  if (respuesta.status !== 204) {
    try {
      cuerpo = await respuesta.json();
    } catch (error) {
      if (respuesta.ok) throw Object.assign(error, { status: respuesta.status });
    }
  }
  if (!respuesta.ok) {
    console.error(`/api/v1 respondió ${respuesta.status}`, cuerpo ?? respuesta.statusText);
    throw Object.assign(new Error(cuerpo?.error ?? respuesta.statusText), { status: respuesta.status });
  }
  return cuerpo;
}

export function plataforma() {
  const { userAgent, maxTouchPoints } = navigator;
  if (/android/i.test(userAgent)) return 'android';
  // El iPad con iPadOS se presenta como Mac; se distingue por la pantalla táctil.
  if (/iphone|ipad|ipod/i.test(userAgent) || (/macintosh/i.test(userAgent) && maxTouchPoints > 1)) return 'ios';
  return 'otro';
}
