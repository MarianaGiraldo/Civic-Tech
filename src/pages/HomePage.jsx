// Inicio (pantalla 05, D1 en escritorio). US-17: eventos activos cerca, en mapa y lista.
import { Icon } from '../components/ui/Icon.jsx';
import { FloatingButton } from '../components/ui/FloatingButton.jsx';
import { Notice } from '../components/ui/Notice.jsx';
import { TopBar } from '../components/ui/TopBar.jsx';
import { EventList } from '../features/eventos/EventList.jsx';
import { EventMap } from '../features/eventos/EventMap.jsx';
import { radioEfectivo } from '../features/eventos/radioBusqueda.js';
import { useNearbyEvents } from '../features/eventos/useNearbyEvents.js';
import { CENTRO_POR_DEFECTO } from '../features/reportes/LocationStatus.jsx';
import { useGeolocation } from '../hooks/useGeolocation.js';
import { navegar } from '../hooks/useRuta.js';
import layout from './Layout.module.css';

/** Radio de la búsqueda en el inicio. */
export const RADIO_INICIO_M = 1000;

/** Por encima de esta imprecisión (m) se avisa que la ubicación es aproximada. */
export const IMPRECISION_AVISO_M = 1000;

/** "±2 km" o "±1,5 km". */
const aKilometros = (m) => `±${(Math.round(m / 100) / 10).toLocaleString('es-CO')} km`;

/** "3 eventos cerca de ti" (Figma 05); mientras carga, "Cerca de ti". */
function tituloLista(cantidad) {
  if (cantidad == null) return 'Cerca de ti';
  return cantidad === 1 ? '1 evento cerca de ti' : `${cantidad} eventos cerca de ti`;
}

export function HomePage() {
  const gps = useGeolocation();
  const sinGps = gps.estado === 'negado' || gps.estado === 'no-disponible';
  const centro = gps.estado === 'listo' ? gps.posicion : sinGps ? CENTRO_POR_DEFECTO : null;
  const ubicado = gps.estado === 'listo';
  const radio = radioEfectivo(RADIO_INICIO_M, ubicado ? gps.posicion.precision : 0);
  const { cargando, eventos, error } = useNearbyEvents(centro, radio);
  const abrir = (id) => navegar(`/eventos/${id}`);

  return (
    <div className={layout.pagina}>
      <TopBar
        title="Civic Tech"
        actions={
          <button type="button" className={layout.accion} aria-label="Mis alertas" onClick={() => navegar('/mis-alertas')}>
            <Icon name="campana" />
          </button>
        }
      />
      <div className={layout.cuerpo}>
        <div className={layout.mapa}>
          {centro && <EventMap center={centro} eventos={eventos} radio={ubicado ? radio : undefined} miUbicacion={ubicado} onOpen={abrir} />}
        </div>
        <main className={layout.panel}>
          <h2 className={layout.titulo}>{tituloLista(!centro || cargando ? null : eventos.length)}</h2>
          {centro && !cargando && eventos.length > 1 && (
            <>
              <p className={`${layout.ayuda} ${layout.soloCelular}`}>Desliza para ver los demás</p>
              <p className={`${layout.ayuda} ${layout.soloEscritorio}`}>Del más cercano al más lejano.</p>
            </>
          )}
          {ubicado && gps.posicion.precision > IMPRECISION_AVISO_M && (
            <Notice variant="info" icon="ubicacion" role="status">
              <p>Ubicación aproximada ({aKilometros(gps.posicion.precision)}). Activa el GPS para mayor precisión.</p>
            </Notice>
          )}
          {sinGps && (
            <Notice variant="info" icon="ubicacion">
              <p>No tenemos tu ubicación: te mostramos el centro de Bogotá. Activa la ubicación para ver lo que pasa cerca.</p>
            </Notice>
          )}
          {error && (
            <Notice variant="peligro" role="alert">
              <p>No pudimos cargar los eventos. Revisa tu conexión.</p>
            </Notice>
          )}
          {!centro || cargando ? <p role="status">Buscando eventos cerca…</p> : <EventList eventos={eventos} onOpen={abrir} />}
        </main>
      </div>
      <FloatingButton icon={<Icon name="mas" />} onClick={() => navegar('/reportar')}>
        Reportar
      </FloatingButton>
    </div>
  );
}
