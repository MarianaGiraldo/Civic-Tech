// Función de vencimiento (D15), seam 2 del #1: se llama con una hora controlada.
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../api/_lib/db.js';
import { limpiarEventos, nuevoDispositivo, P, proyectar, registrarReporte } from '../api/ayudas.js';

afterAll(() => db().end());
beforeEach(limpiarEventos);

const estado = async (id) =>
  (await db()`select estado, motivo_vencimiento, vencido_en from evento where id = ${id}`)[0];

describe('vencer_eventos(hora)', () => {
  it('vence con sin_confirmaciones los ACTIVOS con vence_en menor o igual a la hora, y no toca los demás', async () => {
    const d = await nuevoDispositivo();
    const pasado = (await registrarReporte({ dispositivoId: d, categoria: 'incendio' })).evento_id;
    const justo = (await registrarReporte({ dispositivoId: d, categoria: 'seguridad' })).evento_id;
    const futuro = (await registrarReporte({ dispositivoId: d, categoria: 'infraestructura' })).evento_id;
    const yaVencido = (await registrarReporte({ dispositivoId: d, categoria: 'accidente_transito', punto: await proyectar(P, 500) })).evento_id;
    const hora = new Date('2030-01-01T12:00:00Z');
    await db()`update evento set vence_en = ${new Date(hora.getTime() - 60_000)} where id = ${pasado}`;
    await db()`update evento set vence_en = ${hora} where id = ${justo}`;
    await db()`update evento set vence_en = ${new Date(hora.getTime() + 60_000)} where id = ${futuro}`;
    await db()`
      update evento set estado = 'VENCIDO', vencido_en = '2029-01-01', motivo_vencimiento = 'ya_no_esta', vence_en = '2029-01-01'
      where id = ${yaVencido}`;

    const [{ vencidos }] = await db()`select vencer_eventos(${hora}) as vencidos`;

    expect(vencidos).toBe(2);
    expect(await estado(pasado)).toEqual({ estado: 'VENCIDO', motivo_vencimiento: 'sin_confirmaciones', vencido_en: hora });
    expect(await estado(justo)).toMatchObject({ estado: 'VENCIDO', motivo_vencimiento: 'sin_confirmaciones' });
    expect(await estado(futuro)).toEqual({ estado: 'ACTIVO', motivo_vencimiento: null, vencido_en: null });
    expect(await estado(yaVencido)).toEqual({ estado: 'VENCIDO', motivo_vencimiento: 'ya_no_esta', vencido_en: new Date('2029-01-01T00:00:00Z') });
  });

  it('sin argumentos usa now(), como la llama pg_cron', async () => {
    const d = await nuevoDispositivo();
    const { evento_id } = await registrarReporte({ dispositivoId: d });
    await db()`update evento set vence_en = now() - interval '1 second' where id = ${evento_id}`;

    await db()`select vencer_eventos()`;

    expect((await estado(evento_id)).estado).toBe('VENCIDO');
  });

  it('un evento nuevo dura 60 minutos', async () => {
    const d = await nuevoDispositivo();
    const { evento_id } = await registrarReporte({ dispositivoId: d });

    await db()`select vencer_eventos(now() + interval '59 minutes')`;
    expect((await estado(evento_id)).estado).toBe('ACTIVO');

    await db()`select vencer_eventos(now() + interval '60 minutes')`;
    expect((await estado(evento_id)).estado).toBe('VENCIDO');
  });

  it('la migración de pg_cron se aplica sin pg_cron (las pruebas no lo tienen)', async () => {
    const [{ hay }] = await db()`select exists (select 1 from pg_extension where extname = 'pg_cron') as hay`;
    expect(hay).toBe(false);
  });
});
