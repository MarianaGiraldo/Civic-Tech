# Civic Tech · Alertas vecinales

PWA para que un vecino reporte un incidente en la calle con 3 toques (categoría, gravedad y enviar) y los vecinos que están cerca reciban una sola alerta push. La ubicación sale del GPS, los reportes del mismo incidente a 50 m o menos se agrupan en un evento y el evento desaparece del mapa cuando dos vecinos dicen "Ya no está" o cuando pasa una hora sin confirmaciones.

La app solo avisa a los vecinos: no despacha ni llama a nadie, y no hay operador, brigada ni centro de control (ADR 0001). Por eso, antes de enviar una emergencia médica, un incendio o algo de gravedad Alta, recuerda llamar al 123. Es el MVP del Hito 3 de Sistemas de Información (UNAL, 2026-II), con las 9 historias Must listadas en `CLAUDE.md`.

## Requisitos

- Node 22 o superior.
- Para las pruebas: Docker, o un PostgreSQL con PostGIS propio (ver "Pruebas").
- Para desplegar: un proyecto de Supabase (PostgreSQL con PostGIS y pg_cron) y un proyecto de Vercel.

## Correr en local

```sh
npm install
cp .env.example .env   # y llena los valores
npm run dev
```

`npm run dev` levanta la PWA y la API en el mismo puerto: el plugin `scripts/api-local.js` monta las funciones de `api/v1/` con las mismas reglas de rutas que Vercel. Con `npm run dev -- --mode test` usa la base de `.env.test` en lugar de la de `.env`.

## Pruebas

Con Docker:

```sh
npm test
```

Levanta `postgis/postgis:17-3.5` en el puerto 54329, crea la base de pruebas desde cero, aplica las migraciones y apaga el contenedor al terminar.

Sin Docker, con un PostgreSQL con PostGIS que ya responda en la `DATABASE_URL` de `.env.test` (puerto 54329, usuario y clave `postgres`):

```sh
PRUEBAS_SIN_DOCKER=1 npm test
```

En Debian o Ubuntu ese Postgres se puede montar así:

```sh
sudo apt-get install -y postgresql-16-postgis-3
sudo -u postgres /usr/lib/postgresql/16/bin/initdb -D /tmp/pg -U postgres --auth=trust
sudo -u postgres /usr/lib/postgresql/16/bin/pg_ctl -D /tmp/pg -o "-p 54329 -k /tmp" -l /tmp/pg.log start
psql -h 127.0.0.1 -p 54329 -U postgres -c "alter user postgres password 'postgres'"
```

## Variables de entorno

Están todas en [`.env.example`](.env.example), con una nota sobre de dónde sale cada valor. Nunca subas `.env` ni pegues sus valores en un issue o un prompt. Las pruebas usan [`.env.test`](.env.test), que no tiene secretos.

## Migraciones

Van en `supabase/migrations/`, en orden. No se borra una migración ya aplicada: se crea una nueva. Para aplicarlas en Supabase:

```sh
npx supabase db push --db-url "<URL del pooler en modo sesión, puerto 5432>"
```

El pooler en modo transacción (puerto 6543) no sirve para migrar, y la conexión directa solo funciona con IPv6.

## Despliegue en Vercel

Vercel construye la PWA con `npm run build` (Vite) y publica cada archivo de `api/v1/` como una función serverless de Node. Las carpetas que empiezan con `_`, como `api/_lib/`, no se publican. `vercel.json` manda a `/index.html` toda ruta que no empiece por `/api/`, para que `/eventos/{id}` abra bien al tocar una alerta o al recargar.

Las variables de `.env.example` se cargan en Vercel > Settings > Environment Variables. La base se migra aparte con el comando de la sección anterior.

## Documentación del proyecto

- [`CLAUDE.md`](CLAUDE.md): alcance, reglas de negocio, stack, modelo de datos, API, frontend y comandos. Manda sobre todo lo demás.
- [`GLOSSARY.md`](GLOSSARY.md): el vocabulario del dominio (evento, reporte, sumarse, zona, alerta…).
- [`docs/adr/`](docs/adr/): las decisiones de arquitectura, de la 0001 a la 0007.
- La especificación de criterios y pruebas es el issue #1, y cada ticket es un sub-issue suyo.
