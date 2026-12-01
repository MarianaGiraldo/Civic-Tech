import { firmarToken } from '../_lib/auth.js';
import { db } from '../_lib/db.js';
import { json, leerJson } from '../_lib/http.js';

const PLATAFORMAS = ['android', 'ios', 'otro'];

/** POST /api/v1/dispositivos — única ruta sin token: crea el dispositivo anónimo y devuelve su token. */
export async function POST(request) {
  const { plataforma } = await leerJson(request);
  if (!PLATAFORMAS.includes(plataforma)) {
    return json(422, { error: `plataforma debe ser ${PLATAFORMAS.join(', ')}` });
  }

  const [{ id }] = await db()`insert into dispositivo (plataforma) values (${plataforma}) returning id`;
  return json(201, { token: await firmarToken(id) });
}
