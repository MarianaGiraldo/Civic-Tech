# Una sola PWA con Web Push, sin apps nativas

El vecino abre la app desde un enlace o un QR, sin instalar nada para reportar, y las alertas llegan por Web Push. Una sola base de código cubre Android, iPhone y computador (T1.5, REQ-17 en Won't Have).

## Consequences

- En iPhone, el push solo funciona desde iOS 16.4 y con la PWA agregada a la pantalla de inicio (D21). La app lo explica al activar las alertas.
- Safari no soporta Background Sync, así que la cola sin conexión (US-14, Should) se envía solo cuando el vecino vuelve a abrir la app.
