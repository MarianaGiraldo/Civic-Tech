import { protegido } from '../_lib/auth.js';
import { db } from '../_lib/db.js';
import { json } from '../_lib/http.js';

/** GET /api/v1/categorias */
export const GET = protegido(async () => {
  const categorias = await db()`select id, codigo, nombre, icono, muestra_123 from categoria order by id`;
  return json(200, categorias);
});
