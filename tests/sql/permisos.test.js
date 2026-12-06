// Las funciones de public no se pueden llamar por la Data API de Supabase (/rpc): solo la API,
// que se conecta con el rol dueño de la base. Las pruebas crean los roles anon y authenticated
// de Supabase antes de migrar (tests/setup/base-de-datos.js).
import { afterAll, describe, expect, it } from 'vitest';
import { db } from '../../api/_lib/db.js';

afterAll(() => db().end());

const FUNCIONES = ['registrar_reporte', 'confirmar_evento', 'vencer_eventos', 'contador_vecinos'];

const funcionesPropias = () => db()`
  select p.oid::regprocedure::text as firma
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname = any(${FUNCIONES})`;

describe('permisos de las funciones de public', () => {
  it('existen las funciones que se revisan', async () => {
    const nombres = (await funcionesPropias()).map(({ firma }) => firma.split('(')[0]);
    expect(new Set(nombres)).toEqual(new Set(FUNCIONES));
  });

  it.each(['public', 'anon', 'authenticated'])('%s no puede ejecutarlas', async (rol) => {
    for (const { firma } of await funcionesPropias()) {
      const [{ puede }] = rol === 'public'
        ? await db()`
            select exists (
              select 1 from pg_proc p, aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
              where p.oid = ${firma}::regprocedure and a.grantee = 0 and a.privilege_type = 'EXECUTE'
            ) as puede`
        : await db()`select has_function_privilege(${rol}, ${firma}::regprocedure, 'execute') as puede`;
      expect({ firma, puede }).toEqual({ firma, puede: false });
    }
  });

  it('una función nueva en public tampoco queda abierta a anon', async () => {
    await db()`create or replace function public.prueba_permisos() returns int language sql as 'select 1'`;
    try {
      const [{ puede }] = await db()`select has_function_privilege('anon', 'public.prueba_permisos()', 'execute') as puede`;
      expect(puede).toBe(false);
    } finally {
      await db()`drop function public.prueba_permisos()`;
    }
  });
});
