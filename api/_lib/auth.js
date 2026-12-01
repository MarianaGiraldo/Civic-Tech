// Token anónimo del dispositivo (ADR 0002): JWT HS256 con el id del dispositivo en `sub`, sin vencimiento.
import { jwtVerify, SignJWT } from 'jose';
import { db } from './db.js';
import { json } from './http.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const clave = () => new TextEncoder().encode(process.env.TOKEN_SECRET);

export function firmarToken(dispositivoId) {
  return new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject(dispositivoId).setIssuedAt().sign(clave());
}

/**
 * Envuelve un manejador para que solo lo alcance un dispositivo con token válido y existente.
 * Sin token, con token inválido o con un dispositivo que no está en la base responde 401.
 */
export function protegido(manejador) {
  return async (request) => {
    const dispositivoId = await dispositivoDelToken(request);
    if (!dispositivoId) return json(401, { error: 'Token inválido' });
    return manejador(request, dispositivoId);
  };
}

async function dispositivoDelToken(request) {
  const [, token] = /^Bearer (\S+)$/.exec(request.headers.get('authorization') ?? '') ?? [];
  if (!token) return null;

  let sub;
  try {
    ({ payload: { sub } } = await jwtVerify(token, clave(), { algorithms: ['HS256'] }));
  } catch {
    return null;
  }
  if (!UUID.test(sub ?? '')) return null;

  const [dispositivo] = await db()`select id from dispositivo where id = ${sub}`;
  return dispositivo?.id ?? null;
}
