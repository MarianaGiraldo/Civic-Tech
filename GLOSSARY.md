# Civic Tech · Alertas de eventos críticos

Vocabulario de la PWA con la que un vecino reporta un incidente en la calle y los vecinos cercanos reciben una sola alerta. Sale del vocabulario del T0 y de las decisiones D1 a D24.

## Lo que pasa en la calle

**Incidente**:
Lo que ocurre en la calle: un choque, un poste caído, un incendio. La plataforma nunca lo ve directamente; solo conoce los **Reportes** que llegan sobre él.
_Avoid_: incidencia, caso, emergencia (como nombre genérico)

**Categoría**:
El tipo de **Incidente**. Son cinco: accidente de tránsito, seguridad, infraestructura, emergencia médica e incendio.
_Avoid_: tipo, clase

**Gravedad**:
Qué tan grave le parece el **Incidente** a quien lo reporta: baja, media o alta. La elige el **Vecino** y nadie la corrige.
_Avoid_: prioridad, urgencia, severidad

## Reportes y eventos

**Reporte**:
El aviso individual que un **Vecino** envía desde su **Dispositivo** con **Categoría**, **Gravedad** y ubicación. Siempre pertenece a un **Evento**.
_Avoid_: denuncia, ticket, aviso (como sinónimo de reporte)

**Evento**:
El registro que agrupa todos los **Reportes** del mismo **Incidente**. Es lo que los **Vecinos** ven en el mapa.
_Avoid_: incidente (para el registro), caso, alerta

**Sumarse**:
Cuando un **Reporte** nuevo cae en un **Evento activo** de la misma **Categoría** a menos de 50 m, se suma a ese **Evento** en vez de crear otro.
_Avoid_: deduplicar, fusionar, confirmar (para reportes)

**Evento activo**:
Un **Evento** que se muestra en el mapa y al que se le pueden sumar **Reportes**.
_Avoid_: abierto, en atención, reportado

**Evento vencido**:
Un **Evento** que dejó de mostrarse, porque nadie lo confirmó en 60 minutos o porque dos **Dispositivos** distintos dijeron "Ya no está". No se borra.
_Avoid_: resuelto, cerrado, descartado, eliminado

**Confirmación**:
Lo que un **Dispositivo** dice sobre un **Evento activo**: "Sigue ahí" o "Ya no está". Cada **Dispositivo** tiene una sola por **Evento** y la puede cambiar.
_Avoid_: voto, validación

**Contador de vecinos**:
Cuántos **Dispositivos** distintos reportaron el **Evento** o dicen que sigue ahí.
_Avoid_: confirmaciones (para el número), reportes

## Personas y alertas

**Vecino**:
Quien usa la app, sea para reportar o para recibir **Alertas**. No tiene cuenta.
_Avoid_: usuario, ciudadano, cliente, operador

**Dispositivo**:
El celular o el navegador desde el que un **Vecino** usa la app. Es lo único que la plataforma identifica, con un código anónimo.
_Avoid_: cuenta, usuario, perfil

**Zona**:
El punto aproximado (unos 100 m) alrededor del cual un **Vecino** quiere recibir **Alertas**. Nadie más la ve y se puede borrar.
_Avoid_: dirección, ubicación del vecino, domicilio

**Radio de alerta**:
La distancia alrededor de la **Zona** dentro de la cual llegan **Alertas**: 300 m, 500 m o 1 km.
_Avoid_: rango, alcance, perímetro

**Alerta**:
La notificación que recibe un **Vecino** cuando se crea un **Evento** dentro de su **Radio de alerta**. Solo la dispara el **Reporte** que crea el **Evento**.
_Avoid_: notificación (para el concepto), aviso, push

**Consentimiento**:
La aceptación o el rechazo del aviso de privacidad por parte de un **Dispositivo**, con la versión del aviso que vio. Sin él no se guarda ninguna ubicación.
_Avoid_: permiso, autorización (para esto; los permisos son los del celular)

**Aviso del 123**:
El recuadro que aparece antes de enviar un **Reporte** de emergencia médica o incendio y le dice al **Vecino** que llame él al 123. La plataforma no llama a nadie.
_Avoid_: botón de emergencia, despacho
