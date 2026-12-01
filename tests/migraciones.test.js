// Las migraciones ya se aplicaron sobre una base vacía en tests/setup/base-de-datos.js.
import { afterAll, describe, expect, it } from 'vitest';
import { db } from '../api/_lib/db.js';

afterAll(() => db().end());

describe('migraciones', () => {
  it('crean las 8 tablas del modelo con RLS activo', async () => {
    const tablas = await db()`
      select relname, relrowsecurity from pg_class
      where relnamespace = 'public'::regnamespace and relkind = 'r' and relname <> 'spatial_ref_sys'
      order by relname`;

    expect(tablas).toEqual(
      ['categoria', 'confirmacion', 'consentimiento', 'dispositivo', 'evento', 'notificacion', 'reporte', 'suscripcion_alerta']
        .map((relname) => ({ relname, relrowsecurity: true })),
    );
  });

  it('guardan las ubicaciones como geography con índice GiST', async () => {
    const columnas = await db()`
      select f_table_name as tabla, f_geography_column as columna, srid, type
      from geography_columns order by tabla`;
    const indices = await db()`
      select tablename from pg_indexes where indexdef ilike '%using gist%' order by tablename`;

    expect(columnas).toEqual([
      { tabla: 'evento', columna: 'ubicacion', srid: 4326, type: 'Point' },
      { tabla: 'reporte', columna: 'ubicacion', srid: 4326, type: 'Point' },
      { tabla: 'suscripcion_alerta', columna: 'zona', srid: 4326, type: 'Point' },
    ]);
    expect(indices.map((i) => i.tablename)).toEqual(['evento', 'reporte', 'suscripcion_alerta']);
  });
});
