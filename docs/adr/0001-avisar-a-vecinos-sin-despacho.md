# La plataforma avisa a los vecinos y no gestiona la atención

La app solo informa a los vecinos cercanos: no hay operador, brigada, despacho ni estados como "En atención" o "Resuelto". El modelo anterior dependía de convenios con brigadas, alcaldías y juntas de acción comunal, y no cabía en el tiempo del curso. Lo decidimos en el acta de delimitación del alcance (T0.1, 2 de noviembre de 2026).

## Considered Options

- Centro de control con operador y bandeja de brigada (Hito 1). Se dejó porque dependía de terceros. Puede volver más adelante como un servicio conectado a la API, sin cambiar el flujo del vecino.

## Consequences

- Nadie corrige la gravedad ni descarta reportes falsos. El control es el límite de 5 reportes cada 10 minutos y el botón "Ya no está" (D22), que es más débil que un operador.
- La app no llama al 123. Por eso existe el aviso del 123 antes de enviar emergencias médicas e incendios.
