// Configuración inicial de alertas (US-23): pantallas 03, "Permisos · radio · estado", 04 y 14.
// Es el paso 2 de 2 (el 1 es el aviso de privacidad). Ubicación (o el punto en el mapa si la
// niega), notificaciones y radio; "Ir al mapa" guarda si ya están las dos y lleva al inicio.
// Al activar las notificaciones manda una alerta de prueba y pregunta si llegó (PruebaDeAlertas).
import { useCallback, useState } from 'react';
import { guardarSuscripcion } from '../api/alertas.js';
import { Button } from '../components/ui/Button.jsx';
import { Icon } from '../components/ui/Icon.jsx';
import { Notice } from '../components/ui/Notice.jsx';
import { PointPickerMap } from '../components/ui/PointPickerMap.jsx';
import { TopBar } from '../components/ui/TopBar.jsx';
import { IosInstallGuide } from '../features/alertas/IosInstallGuide.jsx';
import { PruebaDeAlertas } from '../features/alertas/PruebaDeAlertas.jsx';
import { iosSinInstalar } from '../features/alertas/plataforma.js';
import { RadiusPicker } from '../features/alertas/RadiusPicker.jsx';
import { usePushSubscription } from '../features/alertas/usePushSubscription.js';
import { CENTRO_POR_DEFECTO, PRECISION_MAXIMA_M } from '../features/reportes/LocationStatus.jsx';
import { useGeolocation } from '../hooks/useGeolocation.js';
import { navegar } from '../hooks/useRuta.js';
import styles from './AlertsSetupPage.module.css';

export function AlertsSetupPage() {
  const [pidiendoUbicacion, setPidiendoUbicacion] = useState(false);
  const gps = useGeolocation({ activo: pidiendoUbicacion });
  const [zonaMarcada, setZonaMarcada] = useState(null);
  const push = usePushSubscription();
  const [suscripcionPush, setSuscripcionPush] = useState(null);
  const [radio, setRadio] = useState(500);
  const [guardado, setGuardado] = useState({ estado: 'editando' });
  const enIosSinInstalar = iosSinInstalar();

  const leido = pidiendoUbicacion && gps.estado === 'listo';
  const preciso = leido && gps.posicion.precision <= PRECISION_MAXIMA_M;
  const zona = zonaMarcada ?? (preciso ? { lat: gps.posicion.lat, lon: gps.posicion.lon } : null);
  // Sin GPS (negado, sin señal o cualquier otra falla) se marca la zona en el mapa; con GPS impreciso, se confirma.
  const sinGps = pidiendoUbicacion && gps.estado !== 'buscando' && gps.estado !== 'listo';
  const impreciso = leido && !preciso;

  async function activarNotificaciones() {
    try {
      const nueva = await push.suscribir();
      if (nueva) setSuscripcionPush(nueva);
    } catch {
      // usePushSubscription deja el estado en 'error' y la pantalla lo muestra.
    }
  }

  const listo = Boolean(zona && suscripcionPush);
  const suscripcionActual = useCallback(() => suscripcionPush, [suscripcionPush]);

  async function irAlMapa() {
    if (!listo) return navegar('/', { reemplazar: true });
    setGuardado({ estado: 'guardando' });
    try {
      await guardarSuscripcion({ radio_m: radio, zona: { lat: zona.lat, lon: zona.lon }, push: suscripcionPush });
      navegar('/', { reemplazar: true });
    } catch {
      setGuardado({ estado: 'error' });
    }
  }

  return (
    <>
      <TopBar title="Activar alertas" />
      <main className={styles.contenido}>
        <h2 className={styles.encabezado}>Lo que pasa cerca, a tiempo.</h2>
        {enIosSinInstalar && <IosInstallGuide />}
        <p>Toca cada botón y elige “Permitir” en tu celular. Puedes cambiarlo después.</p>

        <section className={styles.paso} aria-labelledby="paso-ubicacion">
          <h3 id="paso-ubicacion" className={styles.titulo}>
            Ubicación
          </h3>
          <p className={styles.nota}>Para ubicar el reporte y ver tu zona.</p>
          {zona ? (
            <p className={styles.hecho} role="status">
              <Icon name="check" /> {zonaMarcada ? 'Zona marcada en el mapa' : 'Ubicación activada'}
            </p>
          ) : sinGps || impreciso ? (
            <>
              <Notice
                variant="advertencia"
                icon="ubicacion"
                title={impreciso ? `Ubicación aproximada · precisión ${Math.round(gps.posicion.precision)} m` : 'No pudimos detectar tu ubicación'}
              >
                <p>Marca en el mapa el punto alrededor del cual quieres recibir alertas.</p>
              </Notice>
              <PointPickerMap
                center={impreciso ? gps.posicion : CENTRO_POR_DEFECTO}
                zoom={impreciso ? 16 : 13}
                label="Mapa para marcar tu zona"
                onConfirm={setZonaMarcada}
              />
            </>
          ) : (
            <Button block variant="secundario" icon={<Icon name="ubicacion" />} onClick={() => setPidiendoUbicacion(true)} disabled={pidiendoUbicacion}>
              {pidiendoUbicacion ? 'Buscando tu ubicación…' : 'Permitir ubicación'}
            </Button>
          )}
        </section>

        <section className={styles.paso} aria-labelledby="paso-notificaciones">
          <h3 id="paso-notificaciones" className={styles.titulo}>
            Notificaciones
          </h3>
          <p className={styles.nota}>Una sola alerta por cada incidente.</p>
          {suscripcionPush ? (
            <>
              <p className={styles.hecho} role="status">
                <Icon name="check" /> Alertas activadas
              </p>
              <PruebaDeAlertas
                obtenerSuscripcion={suscripcionActual}
                automatica
                siguiente="Listo. Ahora elige el radio y toca “Ir al mapa” para terminar."
              />
            </>
          ) : push.estado === 'negado' ? (
            // Pantalla 14, dentro del paso.
            <Notice variant="advertencia" title="Las alertas están bloqueadas" role="alert">
              <p>
                Abre Ajustes del celular → Notificaciones → Civic Tech y permite las alertas. En iPhone, agrega primero la app a
                inicio.
              </p>
              <Button variant="secundario" onClick={activarNotificaciones} disabled={push.pidiendo}>
                {push.pidiendo ? 'Activando…' : 'Volver a intentar'}
              </Button>
            </Notice>
          ) : enIosSinInstalar || push.estado === 'no-disponible' ? (
            <p className={styles.nota}>
              {enIosSinInstalar
                ? 'Primero agrega la app a tu pantalla de inicio con los 3 pasos de arriba.'
                : 'Este navegador no puede recibir alertas.'}
            </p>
          ) : (
            <Button
              block
              variant="secundario"
              icon={<Icon name="campana" />}
              onClick={activarNotificaciones}
              disabled={push.pidiendo}
            >
              {push.pidiendo ? 'Activando…' : 'Permitir notificaciones'}
            </Button>
          )}
          {/* Siempre montado para que el lector de pantalla anuncie el error; no se quita al reintentar. */}
          <div aria-live="polite" className={styles.avisos}>
            {push.estado === 'error' && <p className={styles.error}>No pudimos activar las alertas. Inténtalo de nuevo.</p>}
          </div>
        </section>

        {enIosSinInstalar ? (
          // Prueba del 9 de diciembre (P4): en Safari elegía el radio, tocaba "Ir al mapa" y creía que había quedado
          // guardado. Sin la app en la pantalla de inicio no hay push y la suscripción no se puede guardar.
          <Notice variant="advertencia" icon="campana" title="Tus alertas todavía no quedan activas">
            <p>
              En iPhone se activan desde la app en tu pantalla de inicio. Agrégala con los 3 pasos de arriba, ábrela desde el
              ícono nuevo y activa las alertas ahí.
            </p>
            <p>Mientras tanto, puedes ver el mapa y reportar.</p>
          </Notice>
        ) : (
          <RadiusPicker value={radio} onChange={setRadio} />
        )}

        {guardado.estado === 'error' && (
          <Notice variant="peligro" role="alert">
            <p>No pudimos guardar tus alertas. Revisa tu conexión e inténtalo de nuevo.</p>
          </Notice>
        )}
        <Button block onClick={irAlMapa} disabled={guardado.estado === 'guardando'}>
          Ir al mapa
        </Button>
        <p className={styles.pasoNumero}>Paso 2 de 2</p>
      </main>
    </>
  );
}
