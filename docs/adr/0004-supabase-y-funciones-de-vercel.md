# PostgreSQL con PostGIS en Supabase y la API en funciones de Vercel

La agrupación de reportes y la búsqueda de alertas necesitan consultas por distancia, así que la base es PostgreSQL con PostGIS, administrada en Supabase para no operar un servidor. La API vive en funciones serverless de Node en Vercel, en el mismo repositorio que el frontend, para que las rutas sean las del mapa de API (/api/v1) y la librería web-push funcione sin adaptaciones. El frontend nunca habla directo con las tablas.

## Considered Options

- Edge Functions de Supabase: un proveedor menos, pero Deno complica web-push y las rutas quedarían fuera del repositorio del frontend.
- Servidor propio en Node con Postgres en Render: más control, más trabajo de operación del que cabía en una semana.
- Figma Make con Supabase: la interfaz salía casi gratis, pero su integración se queda corta con consultas espaciales y no teníamos control del código.

## Consequences

- En el plan gratis de Supabase el proyecto se pausa tras una semana sin actividad. Para operar de verdad hace falta el plan Pro.
