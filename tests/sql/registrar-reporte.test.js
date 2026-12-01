// registrar_reporte (seam 2 del #1, US-04): agrupación a 50 m o menos sobre geography.
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../api/_lib/db.js';
import { idCategoria, limpiarEventos, nuevoDispositivo, P, proyectar, registrarReporte } from '../api/ayudas.js';

afterAll(() => db().end());
beforeEach(limpiarEventos);

const evento = async (id) =>
  (await db()`
    select gravedad, estado, st_y(ubicacion::geometry) as lat, st_x(ubicacion::geometry) as lon,
           vence_en, extract(epoch from vence_en - now()) as segundos_restantes
    from evento where id = ${id}`)[0];

const totalEventos = async () => (await db()`select count(*)::int as n from evento`)[0].n;

describe('registrar_reporte', () => {
  it('sin eventos cerca crea uno nuevo con contador 1', async () => {
    const a = await nuevoDispositivo();

    const r = await registrarReporte({ dispositivoId: a });

    expect(r).toEqual({ evento_id: expect.any(String), sumado: false, contador: 1 });
    expect(await totalEventos()).toBe(1);
  });

  it('a 30 m y de la misma categoría se suma: no se mueve el evento y vence_en pasa a ahora + 60 min', async () => {
    const [a, b] = [await nuevoDispositivo(), await nuevoDispositivo()];
    const creado = await registrarReporte({ dispositivoId: a });
    await db()`update evento set vence_en = now() + interval '5 minutes' where id = ${creado.evento_id}`;

    const r = await registrarReporte({ dispositivoId: b, punto: await proyectar(P, 30, 90) });

    expect(r).toEqual({ evento_id: creado.evento_id, sumado: true, contador: 2 });
    const e = await evento(creado.evento_id);
    expect(e.lat).toBeCloseTo(P.lat, 9);
    expect(e.lon).toBeCloseTo(P.lon, 9);
    expect(Number(e.segundos_restantes)).toBeGreaterThan(59 * 60);
    expect(await totalEventos()).toBe(1);
  });

  it('a exactamente 50 m se suma (ST_DWithin incluye el borde)', async () => {
    const [a, b] = [await nuevoDispositivo(), await nuevoDispositivo()];
    const creado = await registrarReporte({ dispositivoId: a });

    const r = await registrarReporte({ dispositivoId: b, punto: await proyectar(P, 50, 0) });

    expect(r).toMatchObject({ evento_id: creado.evento_id, sumado: true });
  });

  it.each([0, 10, 45, 100, 150, 225, 290])('a exactamente 50 m con azimut %i° también se suma', async (azimut) => {
    const [a, b] = [await nuevoDispositivo(), await nuevoDispositivo()];
    const creado = await registrarReporte({ dispositivoId: a });

    const r = await registrarReporte({ dispositivoId: b, punto: await proyectar(P, 50, azimut) });

    expect(r).toMatchObject({ evento_id: creado.evento_id, sumado: true });
  });

  it('a 50,01 m ya no se suma', async () => {
    const [a, b] = [await nuevoDispositivo(), await nuevoDispositivo()];
    await registrarReporte({ dispositivoId: a });

    const r = await registrarReporte({ dispositivoId: b, punto: await proyectar(P, 50.01, 100) });

    expect(r.sumado).toBe(false);
  });

  it('a 51 m crea un evento nuevo', async () => {
    const [a, b] = [await nuevoDispositivo(), await nuevoDispositivo()];
    const creado = await registrarReporte({ dispositivoId: a });

    const r = await registrarReporte({ dispositivoId: b, punto: await proyectar(P, 51, 0) });

    expect(r.sumado).toBe(false);
    expect(r.evento_id).not.toBe(creado.evento_id);
  });

  it('no se suma a un evento de otra categoría aunque esté a 10 m', async () => {
    const [a, b] = [await nuevoDispositivo(), await nuevoDispositivo()];
    const choque = await registrarReporte({ dispositivoId: a, categoria: 'accidente_transito' });

    const r = await registrarReporte({ dispositivoId: b, categoria: 'incendio', punto: await proyectar(P, 10) });

    expect(r.sumado).toBe(false);
    expect(r.evento_id).not.toBe(choque.evento_id);
  });

  it('no se suma a un evento VENCIDO', async () => {
    const [a, b] = [await nuevoDispositivo(), await nuevoDispositivo()];
    const viejo = await registrarReporte({ dispositivoId: a });
    await db()`
      update evento set estado = 'VENCIDO', vencido_en = now(), motivo_vencimiento = 'ya_no_esta'
      where id = ${viejo.evento_id}`;

    const r = await registrarReporte({ dispositivoId: b, punto: await proyectar(P, 10) });

    expect(r.sumado).toBe(false);
    expect(r.evento_id).not.toBe(viejo.evento_id);
  });

  it('no se suma a un evento ACTIVO con vence_en ya pasado aunque el job no haya corrido', async () => {
    const [a, b] = [await nuevoDispositivo(), await nuevoDispositivo()];
    const viejo = await registrarReporte({ dispositivoId: a });
    await db()`update evento set vence_en = now() - interval '1 second' where id = ${viejo.evento_id}`;

    const r = await registrarReporte({ dispositivoId: b, punto: await proyectar(P, 10) });

    expect(r.sumado).toBe(false);
  });

  it.each([
    ['MEDIA', 'ALTA', 'ALTA'],
    ['MEDIA', 'BAJA', 'MEDIA'],
    ['ALTA', 'BAJA', 'ALTA'],
    ['BAJA', 'MEDIA', 'MEDIA'],
  ])('un evento %s con un reporte %s que se suma queda en %s', async (inicial, nueva, final) => {
    const [a, b] = [await nuevoDispositivo(), await nuevoDispositivo()];
    const creado = await registrarReporte({ dispositivoId: a, gravedad: inicial });

    await registrarReporte({ dispositivoId: b, gravedad: nueva, punto: await proyectar(P, 20) });

    expect((await evento(creado.evento_id)).gravedad).toBe(final);
  });

  it('con dos candidatos se suma al más cercano y no los fusiona', async () => {
    const [a, b, c] = [await nuevoDispositivo(), await nuevoDispositivo(), await nuevoDispositivo()];
    // Dos eventos a 60 m entre sí; el reporte queda a 20 m del primero y a 40 m del segundo.
    const lejano = await registrarReporte({ dispositivoId: a, punto: await proyectar(P, 40, 0) });
    const cercano = await registrarReporte({ dispositivoId: b, punto: await proyectar(P, 20, 180) });
    expect(cercano.evento_id).not.toBe(lejano.evento_id);

    const r = await registrarReporte({ dispositivoId: c, punto: P });

    expect(r).toMatchObject({ evento_id: cercano.evento_id, sumado: true });
    expect(await totalEventos()).toBe(2);
  });

  it('con dos candidatos a la misma distancia se suma al más antiguo', async () => {
    const [a, b, c] = [await nuevoDispositivo(), await nuevoDispositivo(), await nuevoDispositivo()];
    const antiguo = await registrarReporte({ dispositivoId: a, punto: await proyectar(P, 30, 90) });
    await db()`update evento set creado_en = now() - interval '5 minutes' where id = ${antiguo.evento_id}`;
    // A 60 m del primero, así que crea su propio evento.
    const nuevo = await registrarReporte({ dispositivoId: b, punto: await proyectar(P, 30, 270) });
    expect(nuevo.sumado).toBe(false);

    const r = await registrarReporte({ dispositivoId: c, punto: P });

    expect(r.evento_id).toBe(antiguo.evento_id);
  });

  it('el mismo dispositivo que vuelve a reportar no sube el contador, pero corre vence_en', async () => {
    const [a, b] = [await nuevoDispositivo(), await nuevoDispositivo()];
    const creado = await registrarReporte({ dispositivoId: a });
    await registrarReporte({ dispositivoId: b, punto: await proyectar(P, 10) });
    await db()`update evento set vence_en = now() + interval '5 minutes' where id = ${creado.evento_id}`;

    const r = await registrarReporte({ dispositivoId: a, punto: await proyectar(P, 5) });

    expect(r).toEqual({ evento_id: creado.evento_id, sumado: true, contador: 2 });
    expect(Number((await evento(creado.evento_id)).segundos_restantes)).toBeGreaterThan(59 * 60);
    const [{ reportes }] = await db()`select count(*)::int as reportes from reporte where evento_id = ${creado.evento_id}`;
    expect(reportes).toBe(3);
  });

  it('dos llamadas simultáneas a 20 m entre sí crean un solo evento', async () => {
    const [a, b] = [await nuevoDispositivo(), await nuevoDispositivo()];
    const punto = await proyectar(P, 20);
    const categoria = await idCategoria('incendio');

    // Cada una en su propia transacción y conexión, con una pausa dentro para que se crucen.
    const enTransaccion = (dispositivo, p) =>
      db().begin(async (sql) => {
        await sql`select pg_sleep(0.05)`;
        const [fila] = await sql`
          select * from registrar_reporte(${dispositivo}, ${categoria}, 'ALTA', ${p.lat}, ${p.lon}, ${5}, ${false})`;
        await sql`select pg_sleep(0.1)`;
        return fila;
      });
    const resultados = await Promise.all([enTransaccion(a, P), enTransaccion(b, punto)]);

    expect(await totalEventos()).toBe(1);
    expect(resultados.map((r) => r.sumado).sort()).toEqual([false, true]);
    expect(resultados[0].evento_id).toBe(resultados[1].evento_id);
  });
});
