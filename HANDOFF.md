# Handoff Civic Tech

Fecha: 2026-12-06. Repositorio: MarianaGiraldo/Civic-Tech, rama main en el merge del PR #22 (e57ce65). Lo que no pude comprobar desde el repositorio va marcado [VERIFICAR].

Revisión del 2026-12-07: el PR #22 se mergeó a las 00:40 UTC y es el único cambio en main desde el #20. Solo toca src/api/cliente.js y tests/componentes/reportar.test.jsx, así que no cambia la API ni el modelo de datos. No queda ningún PR abierto; sigue abierto el issue #1, cuyas decisiones de implementación y textos Mariana dio por aprobadas. El nombre de la materia queda como lo usa la app ("Sistemas de la información"). En main, npm run build compila y las 153 pruebas del proyecto componentes pasan. No pude correr las pruebas de API y SQL aquí: esta máquina no tiene PostGIS y la instalación se detuvo. Se agregaron el resumen de cambios por PR (sección 2) y los anexos A (modelo de datos) y B (API).

## 1. Qué es el proyecto y cómo está organizado

Civic Tech es una PWA para reportar un incidente en la calle con 3 toques (categoría, gravedad, enviar). Los vecinos que tienen la zona dentro de su radio reciben una sola alerta push. La app solo avisa a los vecinos: no despacha ni llama a nadie (ADR 0001). Es el MVP del Hito 3 de Sistemas de Información (UNAL, 2026-II) con 9 historias Must.

Stack: React 19 con Vite 8, vite-plugin-pwa en modo injectManifest (service worker propio en src/sw.js), CSS Modules, Leaflet con teselas de OpenStreetMap. La API son funciones serverless de Vercel en Node 22 bajo /api/v1. La base es Supabase (PostgreSQL con PostGIS y pg_cron), accedida con la librería postgres y prepare: false. Push con web-push y llaves VAPID. Identidad anónima con JWT (jose).

Carpetas principales:
- api/v1: una función por recurso (alertas, aviso-privacidad, categorias, consentimientos, dispositivos, eventos, push, reportes). api/_lib: lo compartido (Vercel no publica carpetas con _).
- src: components/ui, features (alertas, eventos, privacidad, reportes), pages, hooks, api, styles/tokens.css, sw.js.
- supabase/migrations: 6 migraciones, de 20261201000001 a 20261201000006.
- tests: api, sql, componentes, router. Configuración en vitest.config.js (dos proyectos: api con Postgres real y componentes con jsdom).
- docs/adr (ADR 0001 a 0007), docs/consultas/rnf-14-latencia.sql, GLOSSARY.md, CLAUDE.md (manda sobre todo lo demás).
- scripts/api-local.js: plugin de Vite que monta api/v1 en npm run dev.

Ramas: main y una rama por ticket (issue-0 a issue-10), más claude/project-thread-2emdrx (PR #22, ya mergeada; la rama sigue en el remoto). El trabajo se hizo en pila: cada PR se apoyaba en el anterior y se mergeó en orden.

Despliegue: Vercel proyecto civic-tech, con previews por rama. Supabase en la nube, pooler aws-0-us-east-2. Variables en Production y Preview: DATABASE_URL, SUPABASE_URL, SUPABASE_SERVICE_KEY, TOKEN_SECRET, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (dato que me pasó el coordinador; no pude verlo en Vercel). SUPABASE_URL y SUPABASE_SERVICE_KEY no las usa el código. vercel.json reescribe todo lo que no empiece por /api/ hacia /index.html. No hay CI en el repositorio (no existe .github).

## 2. Estado por historia y PR

Los PRs #11 a #20 y el #22 están mergeados en main; no queda ningún PR abierto. Las 6 migraciones están aplicadas en Supabase y el despliegue de Vercel (https://civic-tech-nu.vercel.app/) está probado (confirmado por Mariana el 2026-12-07). Los issues #2 a #10 están cerrados; el #1 (spec de criterios) sigue abierto.

- PR #11, #12, #13 (esqueleto, ajustes y prueba de push): hecho. El PR #13 dejó POST /push/prueba y la página /prueba-push, herramientas del equipo que no están en el mapa de API.
- US-10 aviso de privacidad y consentimiento, PR #14: hecho. Responsable "Universidad Nacional de Colombia, materia Sistemas de la información" y contacto mgiraldo@unal.edu.co (api/_lib/aviso-privacidad.js). Ya no quedan [PENDIENTE] en el código de la app; solo en tests/componentes/api-falsa.js, que es un dato falso de pruebas.
- US-01, US-02 y US-15, reportar con GPS y aviso del 123, PR #15: hecho, con accesibilidad y reintentos sin parpadeo.
- US-04 agrupación, PR #16: hecho. Migraciones 3 y 4 (registrar_reporte, agrupación a 50 m, límite de 5 reportes).
- US-17 eventos cerca en mapa y lista, PR #17: hecho. Incluye mapa, círculo de radio, punto azul, marcadores con ícono y gravedad, grupos y el botón Volver a mi ubicación.
- US-23 activar ubicación y alertas con radio, PR #18: hecho.
- US-22 alerta push, PR #19: hecho. Falta evidencia amplia de RNF-14 (sección 5).
- US-24 Sigue ahí y Ya no está, PR #20: mergeado el 2026-12-06 a las 03:13 UTC. Trae las migraciones 5 y 6, el botón Actualizar, el selector con check, el tope de 50 eventos en GET /eventos, el enlace Saltar a la lista y los arreglos de marcadores con muchos eventos.
- PR #22 (leer() distingue un 5xx sin JSON de "Sin conexión"): mergeado el 2026-12-07, 00:40 UTC. leer() en src/api/cliente.js lanza el error con su código HTTP aunque no haya JSON y registra en consola "/api/v1 respondió <código>".

Las 9 historias Must tienen código en main. Ninguna historia fuera de alcance se implementó.

### Resumen de cambios por PR

- #11 y #12: esqueleto de PWA, API y base con dispositivo anónimo (POST /dispositivos y token JWT). El router de api-local rechaza segmentos que empiezan con _ o . y parametroDeRuta devuelve null con codificación rota para responder 404.
- #13: prueba de push de punta a punta. POST /push/prueba (fuera del mapa de API), página /prueba-push, GET /push/clave-publica (503 sin llaves VAPID) y validación de endpoints de push reales.
- #14: aviso de privacidad en código (api/_lib/aviso-privacidad.js, versión 2026-12-05 hoy), POST /consentimientos que exige la versión vigente, pantallas de consentimiento y rechazo, router propio de 30 líneas (sin react-router).
- #15: reportar con 3 toques, GPS, GPS impreciso con confirmación en mapa, punto manual, aviso del 123, errores y reintentos sin parpadeo. POST /reportes y límite de 5 en 10 minutos.
- #16: migraciones 3 y 4. registrar_reporte agrupa a 50 m, conserva la gravedad más alta, corre vence_en y toma un bloqueo por categoría. contador_vecinos.
- #17: GET /eventos y GET /eventos/{id}, mapa con Leaflet, círculo de radio, punto azul, íconos por categoría, grupos, Volver a mi ubicación.
- #18: GET, PUT y DELETE /alertas/suscripcion, configuración en dos pasos, Mis alertas, guía de iPhone, redondeo de la zona a 3 decimales.
- #19: envío de push desde POST /reportes solo al crear el evento, tabla notificacion con la hora de cada envío, texto de la alerta ("Incendio a 400 m") y consulta de RNF-14.
- #20: migraciones 5 y 6. confirmar_evento (upsert con bloqueo del evento), vencer_eventos y el job de pg_cron; revocación de execute sobre las funciones para public, anon y authenticated. PUT /eventos/{id}/confirmacion, botones en el detalle, botón Actualizar, selector con check, tope de 50 eventos, enlace Saltar a la lista y arreglos de marcadores con muchos eventos.
- #22: solo frontend (src/api/cliente.js y una prueba). leer() ya no llama a respuesta.json() a ciegas: un error de servidor sin JSON se lanza con su código y se registra en consola. Sin cambios de API ni de modelo de datos.

## 3. Pendientes priorizados

1. Repetir la medición de RNF-14 con 20 a 30 alertas (Mariana, con dos o más dispositivos). Hoy hay 2 alertas medidas: p95 0,41 s, promedio 0,36 s, 100 % bajo 30 s (dato del coordinador). Con 2 muestras el p95 no es una evidencia fuerte.
2. Pruebas manuales pendientes del PR #20 (Mariana): evento sin confirmar durante más de 60 minutos pasa a VENCIDO con sin_confirmaciones; dos celulares dicen Ya no está y el evento desaparece del mapa de un tercero; revisión visual contra las pantallas 10, 10b, 11, 12 y D2; texto al 150 % en el detalle.
3. Revisar con lector de pantalla (TalkBack, VoiceOver, NVDA) y en un dispositivo táctil real (Mariana). Los contrastes tienen prueba automática (tests/componentes/contraste.test.js) y capturas en la carpeta revision/contraste del proyecto.
4. Correr npm test completo en la máquina de Mariana (las pruebas de API y SQL necesitan Postgres con PostGIS). El último conteo que reportan los PRs es 287 pruebas pasando, pero no lo corrí aquí.
5. ESLint no está configurado (no hay config ni script de lint). Decidir si hace falta antes de entregar.
6. Documentación que falta para el dossier (código o Mariana): no hay dossier ni manual de mantenimiento en el repo; el comentario del issue #1 del 2026-12-01 deja notas para escribirlos.
7. Deuda técnica conocida: registrar_reporte usa un solo bloqueo (pg_advisory_xact_lock) por categoría para toda la ciudad. Basta para el MVP. Los default privileges de la migración 6 solo cubren funciones creadas por el rol postgres.
8. No implementado a propósito: Ver más o paginación (GET /eventos devuelve como máximo 50, y la lista avisa "Mostramos los 50 eventos más cercanos."). Cola sin conexión (US-14) está fuera de alcance.
9. Sugerencia: commitear este documento al repo (por ejemplo docs/HANDOFF.md) con un PR aparte. No lo hice porque pediste no tocar el repositorio.

## 4. Paso a paso de pruebas

### 4.1 Preparar el entorno

1. Instalar Node 22 o superior y git. Clonar el repo y correr npm install.
2. Copiar .env.example a .env y llenar DATABASE_URL, TOKEN_SECRET, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY y VAPID_SUBJECT. Generar el secreto con node -e "console.log(require('crypto').randomBytes(32).toString('hex'))" y las llaves con npx web-push generate-vapid-keys. Nunca subir .env.
3. Base de datos local para probar a mano, con Docker: docker run -d --name civic-dev -p 54329:5432 -e POSTGRES_PASSWORD=postgres postgis/postgis:17-3.5, crear una base (psql ... -c "create database civic_dev") y aplicar las migraciones en orden con psql -f a cada archivo de supabase/migrations. Es un camino que armé a partir del README, no está documentado allí tal cual: [VERIFICAR]. La alternativa es usar la base de Supabase, con cuidado de no mezclar datos de prueba con los reales.
4. Con la base de .env.test (npm run dev -- --mode test) la API usa la base local de pruebas. Esa base se borra y se recrea cada vez que corre npm test.

### 4.2 Pruebas automáticas

- npm test: levanta Postgres con PostGIS en Docker (puerto 54329), aplica las migraciones y corre vitest. Resultado esperado: todas las pruebas pasan (los PRs reportan 287) y el contenedor se apaga.
- PRUEBAS_SIN_DOCKER=1 npm test: usa el Postgres que ya responda en la URL de .env.test (usuario y clave postgres, puerto 54329). En Debian o Ubuntu el README trae los comandos para montarlo.
- Para ver solo un archivo: npx vitest run tests/sql/vencimiento.test.js (con Postgres arriba si es de api o sql).
- npm run build: debe compilar sin errores y generar la PWA.

### 4.3 Pruebas manuales

Notas previas. En npm run dev el service worker no se registra (vite.config.js no activa devOptions) y npm run preview no monta la API (el plugin api-local solo actúa en el servidor de desarrollo). Por eso el push y la instalación como PWA se prueban en un despliegue de Vercel (preview o producción). El GPS y los permisos funcionan en localhost y en https. Para probar en el celular usa la URL de Vercel.

Flujos, cada uno con su resultado esperado:

1. Aviso de privacidad y consentimiento (US-10). Abrir la app con datos del sitio borrados. Se ve el aviso con "Guardamos tu zona aproximada y la puedes borrar", el responsable y el contacto. Tocar Rechazar muestra "No activamos Civic Tech" y "Llamar al 123"; Volver a privacidad regresa. Tocar Aceptar lleva a /alertas/activar. Sin aceptar, ninguna pantalla pide GPS ni notificaciones.
2. Activar alertas (US-23). En /alertas/activar tocar Permitir ubicación y Permitir notificaciones; elegir 300, 500 o 1000 m (500 por defecto) y tocar Ir al mapa. Esperado: la suscripción se guarda y /mis-alertas la muestra. Con permiso de notificaciones negado aparece "Las alertas están bloqueadas" y el botón Volver a intentar; después de habilitarlo en Ajustes del celular, Volver a intentar completa el paso. En iPhone fuera de la pantalla de inicio aparece la guía de 3 pasos y no se pide el permiso.
3. Mis alertas. Cambiar el radio no mueve la zona. Borrar la zona pide confirmación, termina en "Zona borrada" y GET /alertas/suscripcion responde 404. Activar alertas otra vez vuelve a guardarla.
4. Reportar con GPS (US-01, US-02, US-15). En /reportar elegir categoría y gravedad y tocar enviar. Esperado: pantalla "Reporte recibido" con "Avisamos a N vecinos" y el texto de que bomberos y policía no reciben el aviso. Con categoría emergencia médica o incendio, o gravedad Alta, aparece antes del envío "Para que vengan los bomberos o la policía, llama tú al 123" con el botón "Llamar directamente al 123" (abre tel:123). Sin gravedad, el botón muestra "Elige la gravedad para enviar".
5. Reportar sin GPS. Negar el permiso de ubicación: aparece "No pudimos detectar tu ubicación" y el botón "Activé el GPS, reintentar". También se puede marcar el punto en el mapa; el reporte se envía con punto_manual = true.
6. GPS impreciso. En PC la ubicación suele ser por Wi-Fi o IP y sale peor que 50 m. Esperado: "Ubicación aproximada · precisión N m" y el mapa abierto con el botón "Usar este punto" para confirmar. Para forzar un caso, en Chrome DevTools > Sensors se puede simular ubicación.
7. Sin conexión y reintento. Con DevTools > Network en Offline, tocar enviar. Esperado: "Sin conexión", "Tu reporte no se ha enviado", "Reintentar envío" y "Volver al reporte" (conserva la selección). Volver a conectar y tocar Reintentar envío envía sin parpadear al formulario. Un error 500 de servidor muestra "No pudimos enviar el reporte" solo si el PR #22 está mergeado; hoy en main se vería "Sin conexión".
8. Agrupación (US-04). Enviar dos reportes de la misma categoría a 50 m o menos desde dos dispositivos: el segundo responde sumado = true y la pantalla dice "Ya lo habían reportado". A más de 50 m, o con otra categoría, se crea un evento nuevo. El sexto reporte de un dispositivo en 10 minutos responde 429.
9. Inicio con mapa (US-17). En / aparece el mapa, "N eventos cerca de ti", la lista del más cercano al más lejano, el círculo con el radio, el punto azul de tu ubicación, marcadores con ícono y gravedad, y un número cuando varios eventos se superponen (tocar el grupo abre un popup con scroll).
10. Actualizar y Volver a mi ubicación. Después de crear un evento desde otro dispositivo, tocar Actualizar: el botón muestra "Actualizando…" y la lista cambia sin recargar la página ni perder el zoom. Mover el mapa y tocar Volver a mi ubicación (junto al zoom): recentra en el punto azul.
11. Saltar a la lista. Con teclado, el primer Tab en / muestra el enlace "Saltar a la lista"; Enter lleva el foco a la lista de eventos sin recorrer los marcadores.
12. Tope de 50. Con 50 o más eventos activos cerca, la lista muestra "Mostramos los 50 eventos más cercanos.".
13. Recibir la alerta push (US-22). Dos dispositivos con alertas activas en el mismo barrio; uno reporta. El otro recibe una notificación como "Incendio a 400 m" con "Gravedad alta. Toca para ver el detalle."; quien reportó no la recibe y un reporte que se suma no genera otra. Tocar la notificación abre /eventos/{id}.
14. Confirmar un evento (US-24). En el detalle: Sigue ahí muestra "Gracias por confirmar" y sube el contador; Ya no está muestra "Si otro vecino también lo confirma, dejamos de mostrarlo en el mapa." Cambiar de opción es posible (los botones usan aria-pressed). Cuando un segundo dispositivo distinto dice Ya no está, el evento pasa a VENCIDO y sale de la lista; el detalle de un evento vencido sigue respondiendo y no muestra botones.
15. Vencimiento por tiempo. Dejar un evento 60 minutos sin confirmar y revisar en SQL: select estado, motivo_vencimiento from evento order by creado_en desc limit 5; debe pasar a VENCIDO con sin_confirmaciones. GET /eventos ya lo oculta antes, porque filtra por vence_en.
16. Teclado. Recorrer / , /reportar, /mis-alertas y el detalle solo con Tab, Shift+Tab, Enter y Espacio: el foco siempre se ve, el orden es lógico y los selectores se operan con teclado.
17. Lector de pantalla. Con TalkBack (Android), VoiceOver (iPhone) o NVDA (PC): los botones de solo ícono se anuncian por su etiqueta (por ejemplo "Mis alertas", "Volver a mi ubicación"), la gravedad se lee con texto, y "Lista actualizada" se anuncia al actualizar. Pendiente de verificar por una persona: [VERIFICAR].
18. Contraste y texto grande. Subir el texto del celular al 150 %: nada se corta ni se superpone y los botones siguen con 48 px de alto mínimo. En DevTools > Lighthouse > Accessibility o la extensión axe, no debería haber fallos de contraste AA. Las capturas de referencia están en revision/contraste.
19. Escritorio. Desde 1024 px de ancho, lista y detalle pasan a un panel lateral de 400 px. /reportar se ve como la columna del celular, centrada.

## 5. Cómo medir RNF-14 y otros RNF

RNF-14 (alerta en menos de 30 s en el 95 % de los casos). Medir con 20 a 30 reportes que creen eventos nuevos (cada uno a más de 50 m de los demás o con categoría distinta, y respetando el límite de 5 por dispositivo en 10 minutos) y al menos una suscripción activa ajena al que reporta. Luego correr en el editor SQL de Supabase el contenido de docs/consultas/rnf-14-latencia.sql. Devuelve alertas, alertas_ok, p95_segundos, promedio_segundos y porcentaje_bajo_30_s para los últimos 7 días. Cumple si p95_segundos < 30. Aviso: mide hasta que el servicio de push acepta el envío (notificacion.enviado_en menos evento.creado_en), no hasta que la alerta aparece en el celular; hay que decirlo así en el dossier. Para medir la llegada real, anotar a mano la hora de la creación y la hora en que suena el celular.

RNF-12 (límite de 5 reportes en 10 minutos): enviar 6 POST /reportes seguidos con el mismo token; el sexto responde 429 y no se guarda. Contar con select count(*) from reporte where dispositivo_id = '...' and creado_en > now() - interval '10 minutes'.

RNF-15 (privacidad de la zona): select ST_AsText(zona) from suscripcion_alerta; las coordenadas deben tener 3 decimales. Ninguna respuesta de la API a otro dispositivo debe incluir la zona.

RNF-10 (accesibilidad): ver los pasos 16 a 18 de la sección 4.3. Es manual; solo el contraste tiene prueba automática.

Rendimiento y tamaño: npm run build imprime el tamaño de cada archivo; Lighthouse en Chrome DevTools sobre la URL de Vercel da el puntaje de PWA y rendimiento. No hay umbral fijado en el repo para eso: [VERIFICAR] en el documento de requerimientos.

## 6. Problemas conocidos y trampas

- Caché del service worker. La PWA se actualiza sola (registerType autoUpdate, skipWaiting), pero un celular o una pestaña pueden mostrar la versión vieja un rato. Para probar un despliegue nuevo: cerrar y abrir la PWA dos veces, o en Chrome DevTools > Application > Service Workers marcar "Update on reload" o pulsar Unregister, y Application > Storage > Clear site data.
- Token anónimo. Si se recrea la base, el token guardado en el navegador (localStorage, clave civic-tech.token) deja de valer; la app lo olvida al recibir 401 y pide uno nuevo en el siguiente intento.
- supabase db push a la local o a la nube. Para la nube: npx supabase db push --db-url "<URL del pooler en modo sesión, puerto 5432>". El pooler en modo transacción (6543) no sirve para migrar y la conexión directa solo funciona con IPv6. La URL de la API en Vercel (DATABASE_URL) sí es la del modo transacción 6543. No se borra una migración aplicada: se crea otra. Confirmar siempre a qué base apunta la URL antes de empujar.
- Migraciones en la nube. Las 6 están aplicadas en Supabase (confirmado por Mariana el 2026-12-07).
- pg_cron. La migración 5 solo programa el job si pg_cron está disponible; si no, avisa con un notice y el job no existe. Por eso GET /eventos filtra por vence_en y no depende del job. En el Postgres de pruebas no hay pg_cron, así que el job no se prueba allí.
- Variables de Preview. Vercel pide cargar cada variable por separado en Production y Preview. Una variable que falte en Preview produce 500 en los despliegues de rama (GET /push/clave-publica responde 503 sin llaves VAPID). Después de cambiar variables hay que redesplegar.
- GPS en PC. La ubicación de un portátil es aproximada; es normal ver precisión peor que 50 m y que el círculo de radio cubra la imprecisión. Para pruebas repetibles usar DevTools > Sensors.
- Push en desarrollo. Sin service worker en npm run dev ni API en npm run preview, no hay push local: se prueba en Vercel. En iPhone solo funciona con la PWA agregada a la pantalla de inicio (iOS 16.4 o superior). La página /prueba-push verifica el push sin pasar por un reporte.
- Suscripciones push. Solo se aceptan endpoints de FCM, Apple, Mozilla y Windows por https. Si el servicio responde 404 o 410, la suscripción se borra y hay que volver a activar las alertas.
- Orden de las pruebas. Las de api y sql comparten una sola base y no corren en paralelo; no lanzar dos npm test a la vez.
- Dos numeraciones. La ADR 0001 llama D22 al botón Ya no está y CLAUDE.md llama D22 al límite de reportes. No afecta al código.

## Anexo A. Modelo de datos

Verificado contra supabase/migrations en main. El esquema coincide con la tabla de CLAUDE.md: no hay tablas ni columnas que ninguna pantalla use, y las migraciones 3 a 6 no cambian tablas, solo agregan funciones y el job.

- 0001 esquema: extensión postgis en el esquema extensions. Tablas dispositivo, consentimiento, suscripcion_alerta, categoria, evento, reporte, confirmacion y notificacion. Índices GiST en evento.ubicacion, reporte.ubicacion y suscripcion_alerta.zona. RLS activado en las 8 tablas, sin políticas (la API entra con DATABASE_URL, no por la Data API).
- 0002 categorías: accidente_transito, seguridad, infraestructura, emergencia_medica (muestra_123) e incendio (muestra_123).
- 0003 registrar_reporte: primera versión, siempre crea un evento. La reemplaza la 0004.
- 0004 agrupación: contador_vecinos(evento_id) y registrar_reporte completa. Bloqueo pg_advisory_xact_lock por categoría; busca evento ACTIVO con vence_en > now() de la misma categoría con ST_DWithin sobre geography a 50,001 m (incluye el borde); toma el más cercano y luego el más antiguo; sube la gravedad y corre vence_en 60 min. Si no hay, crea el evento.
- 0005 confirmación y vencimiento: confirmar_evento(evento, dispositivo, tipo) con for update. Crea o cambia la confirmación, corre vence_en solo en el primer Sigue ahí del dispositivo (primer_sigue_ahi_en) y vence el evento con ya_no_esta cuando hay 2 dispositivos distintos. vencer_eventos(p_ahora) vence por sin_confirmaciones. Job vencer-eventos cada minuto si pg_cron está disponible.
- 0006 permisos: revoke execute sobre las funciones de public para public, anon y authenticated, y default privileges para las futuras.

Restricciones del esquema: radio_m solo 300, 500 o 1000 (por defecto 500); suscripcion_alerta.dispositivo_id es único; confirmacion es única por (evento_id, dispositivo_id); un evento ACTIVO no tiene vencido_en ni motivo, y uno VENCIDO exige los dos. notificacion.suscripcion_id pasa a null si se borra la suscripción. Las 6 migraciones están aplicadas en Supabase y el job vencer-eventos está programado con * * * * * (confirmado por Mariana el 2026-12-07).

## Anexo B. API

Verificado contra api/v1 en main. Todas las rutas van bajo /api/v1 y piden token (401 si falta o es inválido), salvo POST /dispositivos.

- POST /dispositivos: 201 con token; 422 plataforma inválida. Sin token.
- GET /aviso-privacidad/vigente: 200, versión 2026-12-05.
- POST /consentimientos: 201; 422 si aceptado no es booleano o la versión no es la vigente (dato nuevo respecto del mapa de API).
- GET /push/clave-publica: 200 con clave; 503 sin llaves VAPID.
- POST /push/prueba: 200 con ok, status y caducada; 422 suscripción inválida. No está en el mapa de API: herramienta del equipo, se puede borrar.
- GET /alertas/suscripcion: 200 con zona, radio_m, activa y actualizado_en; 404 si no hay. Solo la del propio dispositivo.
- PUT /alertas/suscripcion: 200; 422 radio, zona o push inválidos; 403 sin consentimiento. Zona redondeada a 3 decimales. La primera vez exige zona y push; después se puede cambiar solo el radio. Solo acepta endpoints de FCM, Apple, Mozilla y Windows por https.
- DELETE /alertas/suscripcion: 204 siempre.
- GET /categorias: 200.
- POST /reportes: 201 con evento_id, sumado, vecinos_avisados y contador; 403 sin consentimiento; 422 sin gravedad o categoría inexistente; 429 el sexto reporte en 10 minutos. Solo el reporte que crea el evento envía push; si el push falla, responde 201 igual.
- GET /eventos?lat=&lon=&radio=: 200; 422 coordenadas inválidas o radio fuera de 1 a 5000 m. Radio por defecto 500 m. Solo ACTIVOS con vence_en > now(), del más cercano al más lejano, máximo 50, con categoría, gravedad, lat, lon y contador.
- GET /eventos/{id}: 200 (también si está VENCIDO); 404 si no existe o el id no es uuid. Trae estado, contador, creado_en, vence_en, vencido_en, motivo_vencimiento y mi_confirmacion. Un ACTIVO con vence_en pasado se informa VENCIDO con sin_confirmaciones.
- PUT /eventos/{id}/confirmacion: 200 con estado, contador, vence_en y mi_confirmacion; 403 sin consentimiento; 404; 410 si venció; 422 tipo inválido. mi_confirmacion en la respuesta es un agregado respecto de CLAUDE.md.

No hay PATCH ni DELETE sobre /eventos. Diferencias con el mapa de API de CLAUDE.md: POST /consentimientos y PUT /confirmacion devuelven o validan algo más, GET /eventos tiene tope de 50 y radio máximo de 5000 m, y existe POST /push/prueba.
