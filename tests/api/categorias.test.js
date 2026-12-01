import { randomUUID } from 'node:crypto';
import { SignJWT } from 'jose';
import { describe, expect, it } from 'vitest';
import { firmarToken } from '../../api/_lib/auth.js';
import { nuevoToken, usarApi } from './servidor.js';

const pedir = usarApi();

describe('GET /categorias', () => {
  it('responde 200 con las 5 categorías y su muestra_123', async () => {
    const token = await nuevoToken(pedir);

    const { status, cuerpo } = await pedir('/categorias', { token });

    expect(status).toBe(200);
    expect(cuerpo.map(({ codigo, muestra_123 }) => ({ codigo, muestra_123 }))).toEqual([
      { codigo: 'accidente_transito', muestra_123: false },
      { codigo: 'seguridad', muestra_123: false },
      { codigo: 'infraestructura', muestra_123: false },
      { codigo: 'emergencia_medica', muestra_123: true },
      { codigo: 'incendio', muestra_123: true },
    ]);
    expect(cuerpo[0]).toEqual({
      id: expect.any(Number),
      codigo: 'accidente_transito',
      nombre: 'Accidente de tránsito',
      icono: 'auto',
      muestra_123: false,
    });
  });

  describe('responde 401', () => {
    it('sin token', async () => {
      expect((await pedir('/categorias')).status).toBe(401);
    });

    it('con un token mal formado', async () => {
      expect((await pedir('/categorias', { token: 'no-es-un-jwt' })).status).toBe(401);
    });

    it('con un token firmado con otro secreto', async () => {
      const token = await new SignJWT({})
        .setProtectedHeader({ alg: 'HS256' })
        .setSubject(randomUUID())
        .sign(new TextEncoder().encode('otro-secreto'));

      expect((await pedir('/categorias', { token })).status).toBe(401);
    });

    it('con un token válido de un dispositivo que no existe', async () => {
      const token = await firmarToken(randomUUID());

      expect((await pedir('/categorias', { token })).status).toBe(401);
    });
  });
});
