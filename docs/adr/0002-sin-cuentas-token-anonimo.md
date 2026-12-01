# El vecino no tiene cuenta: se identifica el dispositivo con un token anónimo

Pedir registro rompe los 3 toques del reporte (US-01), así que la primera vez que se abre la app el servidor crea un dispositivo y le entrega un token anónimo firmado. Con él se limita el número de reportes, se guarda el consentimiento y se recuerda la suscripción. No guardamos nombre, correo ni teléfono.

## Consequences

- Si la persona borra los datos del navegador, pierde su token y empieza de cero: nuevo consentimiento y nueva suscripción. No hay nada que recuperar.
- En iPhone, la PWA instalada en la pantalla de inicio puede no compartir datos con Safari, lo que la convertiría en otro dispositivo. Hay que comprobarlo en el primer equipo real.
- El límite por dispositivo se puede evadir borrando datos. Lo aceptamos para el MVP.
