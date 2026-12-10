// Mis alertas (pantallas 21, 22 y 23): ver la suscripción, cambiar el radio, mover la zona y borrarla.
// También deja mandar una alerta de prueba para revisar que el dispositivo las muestre.
import { useEffect, useRef, useState } from 'react';
import { borrarSuscripcion, guardarSuscripcion, obtenerSuscripcion } from '../api/alertas.js';
import { Button } from '../components/ui/Button.jsx';
import { Icon } from '../components/ui/Icon.jsx';
import { Notice } from '../components/ui/Notice.jsx';
import { PointPickerMap } from '../components/ui/PointPickerMap.jsx';
import { TopBar } from '../components/ui/TopBar.jsx';
import { IosInstallGuide } from '../features/alertas/IosInstallGuide.jsx';
import { iosSinInstalar } from '../features/alertas/plataforma.js';
import { PruebaDeAlertas } from '../features/alertas/PruebaDeAlertas.jsx';
import { RadiusPicker } from '../features/alertas/RadiusPicker.jsx';
import { usePushSubscription } from '../features/alertas/usePushSubscription.js';
import { PRECISION_MAXIMA_M } from '../features/reportes/LocationStatus.jsx';
import { useGeolocation } from '../hooks/useGeolocation.js';
import { navegar } from '../hooks/useRuta.js';
import styles from './MyAlertsPage.module.css';

export function MyAlertsPage() {
  const [estado, setEstado] = useState({ tipo: 'cargando' });
  const [mensaje, setMensaje] = useState(null);
  const [moviendo, setMoviendo] = useState(false);
  const [porConfirmar, setPorConfirmar] = useState(null);
  const gps = useGeolocation({ activo: moviendo });
  const { suscribir } = usePushSubscription();

  useEffect(() => {
    obtenerSuscripcion()
      .then((suscripcion) => setEstado({ tipo: 'activa', suscripcion }))
      .catch((error) => setEstado({ tipo: error.status === 404 ? 'sin-alertas' : 'error' }));
  }, []);

  // "Usar mi ubicación actual": la única forma de mover la zona (#1, US-23).
  useEffect(() => {
    if (!moviendo || gps.estado === 'buscando') return;
    setMoviendo(false);
    if (gps.estado !== 'listo') {
      setMensaje({ variante: 'peligro', texto: 'No pudimos leer tu ubicación. Revisa el permiso de ubicación.' });
      return;
    }
    if (gps.posicion.precision > PRECISION_MAXIMA_M) {
      // GPS impreciso: la persona confirma el punto en el mapa antes de guardarlo.
      setPorConfirmar(gps.posicion);
      return;
    }
    moverZona(gps.posicion);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moviendo, gps.estado]);

  function moverZona({ lat, lon }) {
    setPorConfirmar(null);
    cambiar({ zona: { lat, lon } }, 'Movimos tu zona a donde estás ahora.');
  }

  async function cambiar(cambios, textoOk) {
    setMensaje(null);
    try {
      const suscripcion = await guardarSuscripcion({ radio_m: estado.suscripcion.radio_m, ...cambios });
      setEstado({ tipo: 'activa', suscripcion });
      setMensaje({ variante: 'exito', texto: textoOk });
    } catch {
      setMensaje({ variante: 'peligro', texto: 'No pudimos guardar el cambio. Inténtalo de nuevo.' });
    }
  }

  async function borrar() {
    try {
      await borrarSuscripcion();
      setEstado({ tipo: 'borrada' });
    } catch {
      setMensaje({ variante: 'peligro', texto: 'No pudimos borrar tu zona. Inténtalo de nuevo.' });
      setEstado((e) => ({ ...e, tipo: 'activa' }));
    }
  }

  // Prueba del 9 de diciembre (P5): "Borrar" estaba al final de la página y la confirmación y el "Listo" aparecían
  // arriba, fuera de la vista; con la letra grande la persona no veía nada y no sabía a dónde ir.
  const inicio = useRef(null);
  useEffect(() => {
    if (estado.tipo !== 'confirmando' && estado.tipo !== 'borrada') return;
    window.scrollTo?.({ top: 0 });
    inicio.current?.focus({ preventScroll: true });
  }, [estado.tipo]);

  const titulos = { confirmando: 'Quitar mis alertas', borrada: 'Alertas quitadas' };
  const cancelarBorrado = () => setEstado((e) => ({ ...e, tipo: 'activa' }));

  return (
    <>
      <TopBar
        title={titulos[estado.tipo] ?? 'Mis alertas'}
        onBack={estado.tipo === 'confirmando' ? cancelarBorrado : () => navegar('/')}
      />
      <main className={styles.contenido} ref={inicio} tabIndex={-1}>
        {estado.tipo === 'cargando' && <p role="status">Cargando…</p>}
        {estado.tipo === 'error' && (
          <Notice variant="peligro" role="alert">
            <p>No pudimos cargar tus alertas. Revisa tu conexión.</p>
          </Notice>
        )}

        {estado.tipo === 'sin-alertas' &&
          (iosSinInstalar() ? (
            // Prueba del 9 de diciembre (P4): en Safari "Mis alertas" no mostraba el radio ni el borrado, y no decía por qué.
            <>
              <p>No tienes alertas activas.</p>
              <p>
                En iPhone, las alertas solo funcionan con la app en tu pantalla de inicio. Cuando la agregues, ábrela desde el
                ícono y activa las alertas: ahí vas a poder cambiar el radio y borrar tu zona.
              </p>
              <IosInstallGuide />
              <Button block variant="secundario" onClick={() => navegar('/')}>
                Volver al mapa
              </Button>
            </>
          ) : (
            <>
              <p>No tienes alertas activas.</p>
              <p>Cuando las actives, aquí vas a poder cambiar el radio y borrar tu zona.</p>
              <Button block onClick={() => navegar('/alertas/activar')}>
                Activar alertas
              </Button>
            </>
          ))}

        {estado.tipo === 'activa' && (
          <>
            <h2 className={styles.encabezado}>Tus alertas</h2>
            <p>Te avisamos de lo que pasa cerca de tu zona. La guardamos aproximada, a unos 100 m, y nadie más la ve.</p>
            <RadiusPicker
              legend="Cambiar el radio"
              value={estado.suscripcion.radio_m}
              onChange={(radio_m) => cambiar({ radio_m }, 'Guardamos el nuevo radio.')}
            />
            <Button block variant="secundario" icon={<Icon name="ubicacion" />} onClick={() => setMoviendo(true)} disabled={moviendo}>
              {moviendo ? 'Buscando tu ubicación…' : 'Usar mi ubicación actual'}
            </Button>
            {porConfirmar && (
              <>
                <Notice variant="advertencia" icon="ubicacion" title={`Tu ubicación no es precisa (${Math.round(porConfirmar.precision)} m)`}>
                  <p>Mueve el mapa hasta que el pin quede en tu zona y toca "Usar este punto".</p>
                </Notice>
                <PointPickerMap center={porConfirmar} zoom={16} label="Mapa para confirmar tu zona" onConfirm={moverZona} />
              </>
            )}
            {mensaje && (
              <p role={mensaje.variante === 'peligro' ? 'alert' : 'status'} className={styles[mensaje.variante]}>
                {mensaje.texto}
              </p>
            )}
            <section className={styles.borrar} aria-labelledby="titulo-ya-no">
              <h3 id="titulo-ya-no" className={styles.subtitulo}>
                ¿Ya no quieres alertas?
              </h3>
              {/* Prueba del 9 de diciembre (P5): "Borrar mi zona" no se entendía. Se dice lo que pasa: no llegan más alertas. */}
              <p>Si las quitas, dejamos de enviarte alertas y borramos la zona que guardamos. Puedes seguir viendo el mapa y reportando.</p>
              <Button block variant="secundario" icon={<Icon name="basura" />} onClick={() => setEstado((e) => ({ ...e, tipo: 'confirmando' }))}>
                Quitar mis alertas
              </Button>
            </section>
            {/* La alerta de prueba va después: en la prueba del 9 de diciembre "Borrar mi zona" quedaba muy abajo. */}
            <PruebaDeAlertas obtenerSuscripcion={suscribir} />
          </>
        )}

        {estado.tipo === 'confirmando' && (
          <section role="alertdialog" aria-labelledby="titulo-borrar" aria-describedby="texto-borrar" className={styles.confirmar}>
            <h2 id="titulo-borrar" className={styles.titulo}>
              ¿Quitar tus alertas?
            </h2>
            <p id="texto-borrar">
              Vas a dejar de recibir alertas y vamos a borrar la zona que guardamos. Si cambias de opinión, puedes activarlas otra
              vez.
            </p>
            <Button block variant="peligro" onClick={borrar} icon={<Icon name="basura" />}>
              Sí, quitar mis alertas
            </Button>
            <Button block variant="secundario" onClick={cancelarBorrado}>
              Cancelar
            </Button>
          </section>
        )}

        {estado.tipo === 'borrada' && (
          <>
            <Notice variant="exito" title="Listo, ya no vas a recibir alertas" role="status">
              <p>Borramos tu zona. Puedes seguir viendo los eventos cercanos en el mapa y reportando.</p>
              <p>Toca “Volver al mapa” para seguir usando la app.</p>
            </Notice>
            <Button block onClick={() => navegar('/')}>
              Volver al mapa
            </Button>
            <Button block variant="secundario" onClick={() => navegar('/alertas/activar')}>
              Activar alertas otra vez
            </Button>
          </>
        )}
      </main>
    </>
  );
}
