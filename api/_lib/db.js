import postgres from 'postgres';

let sql;

/** Conexión a Postgres, creada en el primer uso y reutilizada mientras viva la función. */
export function db() {
  sql ??= postgres(process.env.DATABASE_URL, {
    // DATABASE_URL apunta al pooler de Supabase en modo transacción (puerto 6543),
    // que no admite sentencias preparadas: cada consulta puede caer en otra conexión.
    prepare: false,
  });
  return sql;
}
