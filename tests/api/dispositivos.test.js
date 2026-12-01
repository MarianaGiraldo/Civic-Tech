import { decodeJwt } from 'jose';
import { describe, expect, it } from 'vitest';
import { db } from '../../api/_lib/db.js';
import { usarApi } from './servidor.js';

const pedir = usarApi();

describe('POST /dispositivos', () => {
  it.each(['android', 'ios', 'otro'])('crea un dispositivo %s y responde 201 con su token', async (plataforma) => {
    const { status, cuerpo } = await pedir('/dispositivos', { metodo: 'POST', cuerpo: { plataforma } });

    expect(status).toBe(201);
    const { sub } = decodeJwt(cuerpo.token);
    const [dispositivo] = await db()`select plataforma from dispositivo where id = ${sub}`;
    expect(dispositivo.plataforma).toBe(plataforma);
  });

  it.each([
    ['una plataforma desconocida', { plataforma: 'windows' }],
    ['sin plataforma', {}],
  ])('responde 422 con %s y no guarda nada', async (_caso, cuerpo) => {
    const [{ antes }] = await db()`select count(*)::int as antes from dispositivo`;

    const respuesta = await pedir('/dispositivos', { metodo: 'POST', cuerpo });

    expect(respuesta.status).toBe(422);
    const [{ despues }] = await db()`select count(*)::int as despues from dispositivo`;
    expect(despues).toBe(antes);
  });
});
