# Los eventos no se borran: la confirmación es un PUT por dispositivo

"Ya no está" es la opinión de un vecino, no una orden. Por eso no hay DELETE ni PATCH sobre /eventos: el estado lo cambia solo el servidor, cuando dos dispositivos distintos dicen "Ya no está" o cuando pasan 60 minutos sin confirmaciones. Cada dispositivo tiene una sola confirmación por evento y la cambia con PUT /eventos/{id}/confirmacion, porque en las pruebas RITE (cambio 7) una persona necesitó marcar "Ya no está" después de haber marcado "Sigue ahí" (D24).

## Considered Options

- POST /eventos/{id}/confirmaciones con 409 si el dispositivo ya confirmó (mapa de API del Hito 2). Se dejó porque bloqueaba ese flujo.
- DELETE o PATCH del evento por el vecino: una sola persona podría apagar un incendio real con un toque.

## Consequences

- Repetir "Sigue ahí" desde el mismo dispositivo no vuelve a correr el vencimiento, para que nadie mantenga vivo un evento por su cuenta.
- Los eventos vencidos siguen en la base para medir la latencia de las alertas. Hay que definir un plazo de retención (Ley 1581).
