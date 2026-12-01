// Mis alertas (pantallas 21, 22 y 23): ver la suscripción, cambiar el radio, mover la zona y borrarla.
import { useEffect, useState } from 'react';
import { borrarSuscripcion, guardarSuscripcion, obtenerSuscripcion } from '../api/alertas.js';
import { Button } from '../components/ui/Button.jsx';
import { Icon } from '../components/ui/Icon.jsx';
import { Notice } from '../components/ui/Notice.jsx';
import { PointPickerMap } from '../components/ui/PointPickerMap.jsx';
import { TopBar } from '../components/ui/TopBar.jsx';
import { RadiusPicker } from '../features/alertas/RadiusPicker.jsx';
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

  return (
    <>
      <TopBar title="Mis alertas" onBack={() => navegar('/')} />
      <main className={styles.contenido}>
        {estado.tipo === 'cargando' && <p role="status">Cargando…</p>}
        {estado.tipo === 'error' && (
          <Notice variant="peligro" role="alert">
            <p>No pudimos cargar tus alertas. Revisa tu conexión.</p>
          </Notice>
        )}

        {estado.tipo === 'sin-alertas' && (
          <>
            <p>No tienes alertas activas.</p>
            <Button block onClick={() => navegar('/alertas/activar')}>
              Activar alertas
            </Button>
          </>
        )}

        {estado.tipo === 'activa' && (
          <>
            <Notice variant="exito" icon="campana" title="Tus alertas están activas">
              <p>
                Te avisamos de lo que pase a {estado.suscripcion.radio_m === 1000 ? '1 km' : `${estado.suscripcion.radio_m} m`} o
                menos de tu zona. Guardamos tu zona aproximada y la puedes borrar.
              </p>
            </Notice>
            <RadiusPicker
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
            <Button block variant="texto" icon={<Icon name="basura" />} onClick={() => setEstado((e) => ({ ...e, tipo: 'confirmando' }))}>
              Borrar mi zona
            </Button>
          </>
        )}

        {estado.tipo === 'confirmando' && (
          <section role="alertdialog" aria-labelledby="titulo-borrar" aria-describedby="texto-borrar" className={styles.confirmar}>
            <h2 id="titulo-borrar" className={styles.titulo}>
              ¿Borrar tu zona?
            </h2>
            <p id="texto-borrar">Dejarás de recibir alertas. Puedes volver a activarlas cuando quieras.</p>
            <Button block variant="peligro" onClick={borrar} icon={<Icon name="basura" />}>
              Sí, borrar mi zona
            </Button>
            <Button block variant="secundario" onClick={() => setEstado((e) => ({ ...e, tipo: 'activa' }))}>
              Cancelar
            </Button>
          </section>
        )}

        {estado.tipo === 'borrada' && (
          <>
            <Notice variant="exito" title="Borramos tu zona" role="status">
              <p>Ya no guardamos tu zona y no te llegarán más alertas.</p>
            </Notice>
            <Button block onClick={() => navegar('/')}>
              Ir al inicio
            </Button>
          </>
        )}
      </main>
    </>
  );
}
