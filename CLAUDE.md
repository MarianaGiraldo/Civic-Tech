# Civic Tech · Alertas de eventos críticos (MVP del Hito 3)

PWA para que un ciudadano reporte un incidente en la calle con 3 toques y los vecinos que están cerca reciban una sola alerta. La app avisa a los vecinos. No despacha ni llama a nadie: no hay operador, brigada ni centro de control (acta T0.1).

Proyecto de la asignatura Sistemas de Información (UNAL, 2026-II). La especificación sale de los documentos del Hito 2: inventario de componentes en React, mapa de API, diagrama entidad-relación y prototipo de Figma v2.4. Si algo de este archivo choca con lo que te pidan en un mensaje, pregunta antes de cambiar el código.

## Alcance

Solo estas 9 historias Must (D13, 32 puntos). No agregues funciones fuera de esta lista sin que te lo pidan.

| Historia | Qué hace |
| --- | --- |
| US-10 | Aviso de privacidad y consentimiento antes de usar la app. Se puede borrar la zona guardada |
| US-23 | Activar ubicación y alertas, y elegir radio: 300, 500 (por defecto) o 1000 m |
| US-01 | Reportar con 3 toques: categoría, gravedad y enviar |
| US-02 | La ubicación sale del GPS sin que la persona la escriba |
| US-15 | Aviso para llamar al 123 antes de enviar, si la categoría es emergencia médica o incendio, o si la gravedad es Alta |
| US-04 | Agrupar reportes del mismo incidente en un evento |
| US-22 | Alerta push al vecino cuando se crea un evento dentro de su radio |
| US-17 | Ver en mapa y lista los eventos activos cerca |
| US-24 | "Sigue ahí" y "Ya no está" en el detalle del evento |

Fuera de alcance: operador, brigada, fotos, comentarios, historial, marcar como falso, SMS, estadísticas, cola sin conexión (US-14) y cuentas de usuario.

## Reglas de negocio

- Agrupación (D8, REQ-04): un reporte se suma a un evento ACTIVO de la misma categoría a 50 m o menos (`ST_DWithin` incluye el borde). Usar `ST_DWithin` sobre `geography`, nunca sobre `geometry` en 4326 (mediría en grados). Índice GiST en las columnas de ubicación. Si se suma, el evento guarda la gravedad más alta reportada.
- Una sola alerta por incidente (D20): solo el reporte que crea el evento dispara notificaciones. Los que se suman no notifican.
- A quién avisar (REQ-28): suscripciones activas cuya zona está a una distancia menor o igual a su `radio_m` del evento, excepto el dispositivo que reportó. Cada envío se guarda en `notificacion` con la hora, para medir la latencia (RNF-14: menos de 30 s en el 95 % de los casos).
- Vencimiento (D15): un evento nace con `vence_en = now() + 60 min`. Lo corren a `now() + 60 min` el primer "Sigue ahí" de cada dispositivo y cada reporte que se suma al evento. Pasa a VENCIDO cuando se pasa `vence_en` (motivo `sin_confirmaciones`, job de pg_cron cada minuto) o cuando dos dispositivos distintos tienen "Ya no está" (motivo `ya_no_esta`, se revisa en la misma transacción de la confirmación).
- Los eventos nunca se borran desde la API: solo cambian de estado. GET /eventos filtra `estado = 'ACTIVO' AND vence_en > now()` para no depender del retraso del job.
- Cada dispositivo tiene una sola confirmación por evento, y puede cambiarla de "Sigue ahí" a "Ya no está" o al revés (cambio 7 de las pruebas RITE). Repetir el mismo tipo no cambia nada ni vuelve a correr el vencimiento. Si el evento ya venció, responde 410.
- Contador de vecinos: dispositivos distintos que reportaron el evento o que tienen "Sigue ahí".
- Límite (D22, RNF-12): máximo 5 reportes por dispositivo en 10 minutos. El sexto responde 429 y no se guarda.
- Privacidad de la zona (D19, RNF-15): la zona de la suscripción se redondea a unos 100 m (3 decimales de latitud y longitud) antes de guardarla, nunca se devuelve a otro dispositivo y se puede borrar.
- Sin consentimiento aceptado no se puede guardar la suscripción (403).
- GPS impreciso: si la precisión es peor que 50 m, la PWA pide confirmar el punto en el mapa. GPS negado: la persona marca el punto a mano y se envía `punto_manual = true`.

## Stack

- Frontend: React con Vite, `vite-plugin-pwa` con estrategia injectManifest (necesitamos un `sw.js` propio para el push), CSS Modules. Mapa con Leaflet y teselas de OpenStreetMap.
- API: funciones serverless de Vercel en Node, bajo `/api/v1`, en el mismo repositorio. Una función por recurso del mapa de API.
- Base de datos: Supabase (PostgreSQL con PostGIS y pg_cron). La API se conecta con `DATABASE_URL` usando la librería `postgres` (con `prepare: false`, porque apunta al pooler de Supabase en modo transacción). Las credenciales solo viven en variables de entorno del servidor. El frontend nunca habla directo con las tablas.
- Push: Web Push con llaves VAPID y la librería `web-push`, enviado desde el handler de POST /reportes. Si el servicio de push responde 404 o 410, se borra la suscripción.
- Identidad: sin cuentas. POST /dispositivos crea un dispositivo y devuelve un token anónimo firmado (JWT con `jose`, secreto en `TOKEN_SECRET`). La PWA lo guarda y lo manda en `Authorization: Bearer`.
- Despliegue: Vercel para frontend y API, Supabase para la base.

Variables de entorno (en `.env.example`, nunca valores reales en el repo): `DATABASE_URL`, `TOKEN_SECRET`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`. Opcionales, sin uso por ahora: `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`.

## Modelo de datos

Tablas del diagrama entidad-relación del Hito 2. No agregues campos que ninguna pantalla use. Las migraciones van en `supabase/migrations/` en orden.

| Tabla | Campos principales |
| --- | --- |
| dispositivo | id (uuid), plataforma ('android', 'ios', 'otro'), creado_en |
| consentimiento | id, dispositivo_id, version_aviso, aceptado (bool), creado_en |
| suscripcion_alerta | id, dispositivo_id (único), zona geography(Point,4326), radio_m (300, 500 o 1000), endpoint, p256dh, auth, activa, actualizado_en |
| categoria | id, codigo, nombre, icono, muestra_123 (bool) |
| evento | id, categoria_id, ubicacion geography(Point,4326), gravedad ('BAJA', 'MEDIA', 'ALTA'), estado ('ACTIVO', 'VENCIDO'), creado_en, vence_en, vencido_en, motivo_vencimiento ('sin_confirmaciones', 'ya_no_esta') |
| reporte | id, evento_id, dispositivo_id, gravedad, ubicacion geography(Point,4326), precision_m, punto_manual (bool), creado_en |
| confirmacion | id, evento_id, dispositivo_id, tipo ('sigue_ahi', 'ya_no_esta'), primer_sigue_ahi_en (null hasta el primer "Sigue ahí" del dispositivo; después no cambia), creado_en, actualizado_en; único (evento_id, dispositivo_id) |
| notificacion | id, evento_id, suscripcion_id, enviado_en, ok (bool) |

Categorías (D7): accidente de tránsito, seguridad, infraestructura, emergencia médica (muestra_123) e incendio (muestra_123). El aviso del 123 aparece si la categoría tiene muestra_123 o si la gravedad es Alta, como en el Figma.

La agrupación y la creación del evento van en una sola función SQL (`registrar_reporte`) que corre en una transacción, para que dos reportes simultáneos no creen dos eventos.

## API

Todas las rutas bajo `/api/v1`, JSON. Todas las rutas menos POST /dispositivos exigen el token; sin token, con token inválido o con un dispositivo inexistente responden 401.

| Método y ruta | Respuestas |
| --- | --- |
| POST /dispositivos | Body `{ "plataforma": "android" \| "ios" \| "otro" }`. 201 con token; 422 si la plataforma no es válida |
| GET /aviso-privacidad/vigente | 200 con texto y versión |
| POST /consentimientos | 201 |
| GET /push/clave-publica | 200 |
| GET /alertas/suscripcion | 200; 404 si no hay |
| PUT /alertas/suscripcion | 200; 422 radio inválido; 403 sin consentimiento |
| DELETE /alertas/suscripcion | 204 |
| GET /categorias | 200 |
| POST /reportes | 201 con evento_id, sumado (bool), vecinos_avisados y contador; 403 sin consentimiento; 422 sin gravedad; 429 límite |
| GET /eventos?lat=&lon=&radio= | 200, solo ACTIVOS, del más cercano al más lejano, con contador |
| GET /eventos/{id} | 200 con estado, contador y `mi_confirmacion` (null, 'sigue_ahi' o 'ya_no_esta'); un evento VENCIDO también responde 200; 404 si no existe |
| PUT /eventos/{id}/confirmacion | Body `{ "tipo": "sigue_ahi" \| "ya_no_esta" }`. 200 con estado, contador y vence_en; 403 sin consentimiento; 410 si ya venció; 422 si el tipo no es válido |

No hay PATCH ni DELETE sobre /eventos: el estado lo cambia solo el servidor.

## Frontend

Estructura por funcionalidad, como en el inventario del Hito 2:

```
src/
  sw.js                  # push y clic en la notificación (abre /eventos/{id})
  styles/tokens.css      # variables del sistema de diseño de Figma
  components/ui/         # Button, FloatingButton, TopBar, BottomSheet, Notice, Icon
  features/reportes/     # CategoryPicker, SeverityPicker, LocationStatus, EmergencyCallNotice, ReportConfirmation, useReportForm
  features/eventos/      # SeverityBadge, EventCard, EventList, EventDetail, EventMap, useNearbyEvents
  features/alertas/      # RadiusPicker, usePushSubscription
  pages/                 # ConsentPage, AlertsSetupPage, MyAlertsPage, HomePage, ReportPage, EventDetailPage
  api/                   # una función por endpoint
  hooks/                 # useGeolocation, useOnlineStatus, useMediaQuery
```

- Un componente de `components/ui` nunca importa de `features`. Las páginas solo juntan piezas.
- Las variantes de Figma son props (`variant`, `selected`, `severity`), no componentes distintos.
- Los componentes usan solo variables semánticas de `tokens.css`, nunca colores fijos.
- Accesibilidad (RNF-10): ningún texto menor a 16 px, áreas táctiles de al menos 48 px, foco visible, contraste AA, la gravedad siempre con ícono y texto, y `aria-label` en los botones que son solo ícono. El diseño no se rompe con el texto del celular al 150 %.
- Mobile first. Desde 1024 px de ancho la lista y el detalle pasan a un panel lateral de 400 px. ReportPage no tiene diseño de escritorio en el MVP: desde 1024 px se muestra la misma columna del celular, centrada. Las pantallas D3 y D4 del Figma quedan fuera del MVP.
- MyAlertsPage (pantallas 21 a 23) muestra la suscripción activa, permite cambiar el radio y borrar la zona. AlertsSetupPage es solo la configuración inicial.
- En iPhone, el push solo funciona con la PWA agregada a la pantalla de inicio (iOS 16.4 o superior). Al activar alertas en iOS fuera de modo standalone, mostrar la guía "¿Usas iPhone? Sigue estos 3 pasos" debajo del título.

Textos validados con usuarios (versión v2.2 del prototipo). No los cambies sin pedirlo:

- Título del aviso del 123: "Para que vengan los bomberos o la policía, llama tú al 123"
- Debajo: "Esta app solo avisa a tus vecinos. Después de llamar, vuelve y envía el aviso."
- Botón: "Llamar directamente al 123" (abre `tel:123`)
- Confirmación de reporte nuevo: "Tu reporte ya está en el mapa…" y "Los bomberos y la policía no reciben este aviso: si es grave, llama al 123."
- Después de "Ya no está": "Si otro vecino también lo confirma, dejamos de mostrarlo en el mapa."
- Permisos: "Toca cada botón y elige “Permitir” en tu celular". La configuración muestra "Paso 1 de 2" y "Paso 2 de 2".
- Aviso de privacidad: "Guardamos tu zona aproximada y la puedes borrar".

## Diseño (Figma)

Archivo: [Civic Tech - Prototipo Hito 2](https://www.figma.com/design/Ag1SAeBGAanE8WZgAMyC5k/Civic-Tech---Prototipo-Hito-2). La página "Sistema" tiene los componentes y las variables; "Prototipo (celular y escritorio)" tiene las pantallas. La versión de referencia es la v2.4.

- Lee el frame de la pantalla que vas a construir antes de escribir su código. El enlace de cada pantalla está en su issue.
- Lo que devuelve Figma es una referencia: adáptalo a los componentes de `src/components/ui` y a las variables de `tokens.css`, sin estilos sueltos.
- Las variables de Figma pasan a `tokens.css` con el mismo nombre, cambiando la barra por guion.
- Si un texto de Figma choca con los textos validados de este archivo, ganan los de este archivo.
- Las pantallas "Reporte · categoría · gravedad", "· Error" y "Permisos · radio · estado" son estados de ReportPage y AlertsSetupPage, no páginas.
- La pantalla 16 (Falta gravedad) quedó sin uso: el error de gravedad está en las pantallas "· Error".

## Cómo trabajar

- Antes de escribir código para una tarea nueva, propón un plan corto y espera aprobación.
- Trabaja por historia: una historia, sus pruebas y un commit. Cita la historia en el mensaje (por ejemplo `US-04: agrupación a 50 m`), porque el dossier traza requerimiento, pantalla, endpoint, tabla y commit.
- Pruebas mínimas: la función `registrar_reporte` (se suma a 50 m o menos, crea a más de 50 m, no se suma con otra categoría ni con un evento vencido), el límite de 5 reportes, el vencimiento y los códigos de respuesta de cada endpoint.
- No subas secretos. No desactives la verificación TLS. No borres migraciones ya aplicadas: crea una nueva.
- Si una regla de este archivo no se puede cumplir con el stack, dilo y propone una alternativa en lugar de cambiarla en silencio.

## Comandos

- Desarrollo: `npm run dev`. Levanta la PWA y la API en el mismo puerto (el plugin `scripts/api-local.js` monta `api/v1/*`) con las variables de `.env`. Con `npm run dev -- --mode test` usa la base local de `.env.test`.
- Pruebas: `npm test`. Necesita Docker: levanta Postgres con PostGIS (`postgis/postgis:17-3.5`) en el puerto 54329, aplica las migraciones desde cero y lo apaga al terminar.
- Pruebas sin Docker: `PRUEBAS_SIN_DOCKER=1 npm test`. No levanta el contenedor: usa el Postgres con PostGIS que ya responda en la `DATABASE_URL` de `.env.test` (puerto 54329, usuario y clave `postgres`). Igual borra y crea la base de pruebas y aplica las migraciones.
- Migraciones: `npx supabase db push --db-url "<URL del pooler en modo sesión, puerto 5432>"`. El pooler en modo transacción (6543) no sirve para migrar, y la conexión directa solo funciona con IPv6.
- Build: `npm run build`.
- Rutas de la API: siguen las reglas de archivos de Vercel, también en local. `/api/v1/alertas/suscripcion` es `api/v1/alertas/suscripcion.js` y `/api/v1/eventos/{id}/confirmacion` es `api/v1/eventos/[id]/confirmacion.js`. El manejador lee el `id` de la URL del Request con `parametroDeRuta` de `api/_lib/http.js`.
- Las funciones de `api/v1/` exportan `GET`, `POST`, `PUT` o `DELETE` con `Request` y `Response` estándar. Lo compartido va en `api/_lib/` (Vercel no publica las carpetas que empiezan con `_`).

## Agent skills

### Issue tracker

Los issues viven en GitHub Issues de `MarianaGiraldo/Civic-Tech` (CLI `gh`). See `docs/agents/issue-tracker.md`.

### Triage labels

Etiquetas por defecto: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` y `docs/adr/` en la raíz. See `docs/agents/domain.md`.