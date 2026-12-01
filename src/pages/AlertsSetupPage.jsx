// Configuración inicial de alertas (US-23): pantallas 03, "Permisos · radio · estado", 04 y 14.
// Paso 1 de 2: ubicación (o el punto en el mapa si la niega). Paso 2 de 2: notificaciones.
import { useState } from 'react';
import { guardarSuscripcion } from '../api/alertas.js';
import { Button } from '../components/ui/Button.jsx';
import { Icon } from '../components/ui/Icon.jsx';
import { Notice } from '../components/ui/Notice.jsx';
import { PointPickerMap } from '../components/ui/PointPickerMap.jsx';
import { TopBar } from '../components/ui/TopBar.jsx';
import { IosInstallGuide } from '../features/alertas/IosInstallGuide.jsx';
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

  async function guardar() {
    setGuardado({ estado: 'guardando' });
    try {
      await guardarSuscripcion({ radio_m: radio, zona: { lat: zona.lat, lon: zona.lon }, push: suscripcionPush });
      setGuardado({ estado: 'guardado' });
    } catch {
      setGuardado({ estado: 'error' });
    }
  }

  const irAlInicio = () => navegar('/', { reemplazar: true });

  if (guardado.estado === 'guardado') {
    return (
      <>
        <TopBar title="Alertas" />
        <main className={styles.contenido}>
          <Notice variant="exito" title="Listo, tus alertas están activas" role="status">
            <p>Te avisaremos cuando un vecino reporte algo a {radio === 1000 ? '1 km' : `${radio} m`} o menos de tu zona.</p>
          </Notice>
          <Button block onClick={irAlInicio}>
            Ir al inicio
          </Button>
        </main>
      </>
    );
  }

  return (
    <>
      <TopBar title="Activa tus alertas" />
      <main className={styles.contenido}>
        {enIosSinInstalar && <IosInstallGuide />}
        <p>Toca cada botón y elige “Permitir” en tu celular</p>

        <section className={styles.paso} aria-labelledby="paso-1">
          <h2 id="paso-1" className={styles.titulo}>
            Paso 1 de 2 · Tu zona
          </h2>
          {zona ? (
            <p className={styles.hecho} role="status">
              <Icon name="check" /> {zonaMarcada ? 'Zona marcada en el mapa' : 'Ubicación activada'}
            </p>
          ) : sinGps || impreciso ? (
            <>
              <Notice
                variant="advertencia"
                icon="ubicacion"
                title={impreciso ? `Tu ubicación no es precisa (${Math.round(gps.posicion.precision)} m)` : 'No tenemos tu ubicación'}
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
              {pidiendoUbicacion ? 'Buscando tu ubicación…' : 'Activar ubicación'}
            </Button>
          )}
          <p className={styles.nota}>Guardamos tu zona aproximada (unos 100 m) y nadie más la ve.</p>
        </section>

        <section className={styles.paso} aria-labelledby="paso-2">
          <h2 id="paso-2" className={styles.titulo}>
            Paso 2 de 2 · Alertas
          </h2>
          {suscripcionPush ? (
            <p className={styles.hecho} role="status">
              <Icon name="check" /> Alertas activadas
            </p>
          ) : push.estado === 'negado' ? (
            <Notice variant="advertencia" title="Las notificaciones están bloqueadas" role="alert">
              <p>
                Sin notificaciones no podemos avisarte. Para activarlas después, entra a los ajustes de tu navegador, busca
                este sitio y permite las notificaciones.
              </p>
              <p>Puedes seguir reportando y viendo el mapa.</p>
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
              disabled={push.estado === 'pidiendo'}
            >
              Activar alertas
            </Button>
          )}
          {push.estado === 'error' && (
            <p role="alert" className={styles.error}>
              No pudimos activar las alertas. Inténtalo de nuevo.
            </p>
          )}
        </section>

        <RadiusPicker value={radio} onChange={setRadio} />

        {guardado.estado === 'error' && (
          <Notice variant="peligro" role="alert">
            <p>No pudimos guardar tus alertas. Revisa tu conexión e inténtalo de nuevo.</p>
          </Notice>
        )}
        <Button block onClick={guardar} disabled={!zona || !suscripcionPush || guardado.estado === 'guardando'}>
          Guardar mis alertas
        </Button>
        <Button block variant="texto" onClick={irAlInicio}>
          Ahora no
        </Button>
      </main>
    </>
  );
}
