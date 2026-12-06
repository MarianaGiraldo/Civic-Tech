import { decodeJwt } from 'jose';
import { describe, expect, it } from 'vitest';
import { conConsentimiento } from '../../api/_lib/consentimiento.js';
import { db } from '../../api/_lib/db.js';
import { nuevoToken, usarApi } from './servidor.js';

const pedir = usarApi();

const vigente = async (token) => (await pedir('/aviso-privacidad/vigente', { token })).cuerpo;

describe('GET /aviso-privacidad/vigente', () => {
  it('responde 200 con la versión y el texto, con la línea validada y las secciones de la Ley 1581', async () => {
    const token = await nuevoToken(pedir);

    const { status, cuerpo } = await pedir('/aviso-privacidad/vigente', { token });

    expect(status).toBe(200);
    expect(cuerpo.version).toEqual(expect.any(String));
    expect(cuerpo.resumen).toBe('Guardamos tu zona aproximada y la puedes borrar');
    expect(cuerpo.secciones.map((s) => s.titulo)).toEqual([
      'Responsable de los datos',
      'Para qué usamos tus datos',
      'Tus derechos',
      'Consultas y reclamos',
    ]);
  });

  it('responde 401 sin token', async () => {
    expect((await pedir('/aviso-privacidad/vigente')).status).toBe(401);
  });
});

describe('POST /consentimientos', () => {
  it.each([true, false])('guarda la decisión aceptado=%s con la versión y la fecha, y responde 201', async (aceptado) => {
    const token = await nuevoToken(pedir);
    const { version } = await vigente(token);

    const { status, cuerpo } = await pedir('/consentimientos', {
      metodo: 'POST',
      token,
      cuerpo: { version_aviso: version, aceptado },
    });

    expect(status).toBe(201);
    expect(cuerpo).toEqual({ id: expect.any(String), version_aviso: version, aceptado, creado_en: expect.any(String) });
    const filas = await db()`select dispositivo_id, version_aviso, aceptado, creado_en from consentimiento where id = ${cuerpo.id}`;
    expect(filas).toEqual([
      { dispositivo_id: decodeJwt(token).sub, version_aviso: version, aceptado, creado_en: expect.any(Date) },
    ]);
  });

  it.each([
    ['sin aceptado', (version) => ({ version_aviso: version })],
    ['con aceptado que no es booleano', (version) => ({ version_aviso: version, aceptado: 'si' })],
    ['sin versión', () => ({ aceptado: true })],
    ['con una versión que no es la vigente', () => ({ version_aviso: 'version-vieja', aceptado: true })],
  ])('responde 422 %s y no guarda nada', async (_caso, cuerpo) => {
    const token = await nuevoToken(pedir);
    const { version } = await vigente(token);

    const respuesta = await pedir('/consentimientos', { metodo: 'POST', token, cuerpo: cuerpo(version) });

    expect(respuesta.status).toBe(422);
    const [{ total }] = await db()`select count(*)::int as total from consentimiento where dispositivo_id = ${decodeJwt(token).sub}`;
    expect(total).toBe(0);
  });

  it('responde 401 sin token', async () => {
    expect((await pedir('/consentimientos', { metodo: 'POST', cuerpo: { aceptado: true } })).status).toBe(401);
  });
});

describe('conConsentimiento (chequeo reutilizable)', () => {
  const manejador = conConsentimiento(async (_request, dispositivoId) => Response.json({ dispositivoId }));
  const llamar = (token) =>
    manejador(new Request('http://local/api/v1/x', { headers: token ? { authorization: `Bearer ${token}` } : {} }));
  const decidir = async (token, aceptado) =>
    pedir('/consentimientos', { metodo: 'POST', token, cuerpo: { version_aviso: (await vigente(token)).version, aceptado } });

  it('deja pasar al dispositivo cuya última decisión es aceptar', async () => {
    const token = await nuevoToken(pedir);
    await decidir(token, true);

    const respuesta = await llamar(token);

    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual({ dispositivoId: decodeJwt(token).sub });
  });

  it('responde 403 sin ningún consentimiento', async () => {
    expect((await llamar(await nuevoToken(pedir))).status).toBe(403);
  });

  it('responde 403 si rechazó el aviso', async () => {
    const token = await nuevoToken(pedir);
    await decidir(token, false);

    expect((await llamar(token)).status).toBe(403);
  });

  it('responde 403 si aceptó y después rechazó (cuenta la última decisión)', async () => {
    const token = await nuevoToken(pedir);
    await decidir(token, true);
    await decidir(token, false);

    expect((await llamar(token)).status).toBe(403);
  });

  it('responde 401 sin token, antes de mirar el consentimiento', async () => {
    expect((await llamar()).status).toBe(401);
  });
});
