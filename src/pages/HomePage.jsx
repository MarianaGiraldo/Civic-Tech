// Inicio (pantalla 05, D1 en escritorio). US-17: eventos activos cerca, en mapa y lista.
import { useCallback, useEffect, useState } from 'react';
import { Button } from '../components/ui/Button.jsx';
import { Icon } from '../components/ui/Icon.jsx';
import { FloatingButton } from '../components/ui/FloatingButton.jsx';
import { Notice } from '../components/ui/Notice.jsx';
import { TopBar } from '../components/ui/TopBar.jsx';
import { EventList } from '../features/eventos/EventList.jsx';
import { EventMap } from '../features/eventos/EventMap.jsx';
import { radioEfectivo, TOPE_EVENTOS } from '../features/eventos/radioBusqueda.js';
import { useNearbyEvents } from '../features/eventos/useNearbyEvents.js';
import { CENTRO_POR_DEFECTO } from '../features/reportes/LocationStatus.jsx';
import { AccesibilidadBoton } from '../features/accesibilidad/AccesibilidadBoton.jsx';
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

/** Texto del aviso de error: distingue servidor de falta de conexión y dice si se conservan datos. */
export function textoErrorEventos(tipo, hayDatos) {
  if (tipo === 'sin-conexion') {
    return hayDatos ? 'No hay conexión. Te mostramos lo último que tenemos.' : 'No pudimos cargar los eventos. Revisa tu conexión.';
  }
  return hayDatos
    ? 'No pudimos actualizar: el servidor no respondió bien. Te mostramos lo último que tenemos.'
    : 'No pudimos cargar los eventos. El servidor no respondió bien, intenta de nuevo en un momento.';
}

/** "Actualizado hace un momento" durante el primer minuto; después, la hora. */
export function textoActualizado(fecha, ahora) {
  if (ahora - fecha.getTime() < 60_000) return 'Actualizado hace un momento';
  return `Actualizado a las ${fecha.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}`;
}

export function HomePage() {
  const gps = useGeolocation();
  const sinGps = gps.estado === 'negado' || gps.estado === 'no-disponible';
  const centro = gps.estado === 'listo' ? gps.posicion : sinGps ? CENTRO_POR_DEFECTO : null;
  const ubicado = gps.estado === 'listo';
  const radio = radioEfectivo(RADIO_INICIO_M, ubicado ? gps.posicion.precision : 0);
  const { cargando, actualizando, eventos, error, tipoError, actualizadoEn, refrescar } = useNearbyEvents(centro, radio);
  const [anuncio, setAnuncio] = useState('');
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  const actualizar = async () => {
    setAnuncio('');
    const resultado = await refrescar();
    setAnuncio(resultado === 'ok' ? 'Lista actualizada' : '');
    setAhora(Date.now());
  };
  // Estable: si cambiara en cada render, el mapa redibujaría los marcadores y cerraría el popup de un grupo.
  const abrir = useCallback((id) => navegar(`/eventos/${id}`), []);

  // Enlace de teclado: salta los marcadores del mapa (uno por Tab) y va a la lista.
  const saltarALista = (e) => {
    e.preventDefault();
    document.getElementById('lista-eventos')?.focus();
  };

  return (
    <div className={layout.pagina}>
      <a href="#lista-eventos" className={layout.saltar} onClick={saltarALista}>
        Saltar a la lista
      </a>
      <TopBar
        title="Civic Tech"
        actions={
          <>
            <AccesibilidadBoton className={layout.accion} />
            <button type="button" className={layout.accion} onClick={() => navegar('/mis-alertas')}>
              <Icon name="campana" />
              Mis alertas
            </button>
          </>
        }
      />
      <div className={layout.cuerpo}>
        <div className={layout.mapa}>
          {centro && <EventMap center={centro} eventos={eventos} radio={ubicado ? radio : undefined} miUbicacion={ubicado} onOpen={abrir} />}
        </div>
        <main id="lista-eventos" tabIndex={-1} className={layout.panel}>
          <div className={layout.encabezado}>
            <h2 className={layout.titulo}>{tituloLista(!centro || cargando ? null : eventos.length)}</h2>
            {centro && !cargando && (
              <Button
                variant="secundario"
                className={layout.actualizar}
                icon={<Icon name="refrescar" className={actualizando ? layout.girando : undefined} />}
                disabled={actualizando}
                aria-busy={actualizando}
                onClick={actualizar}
              >
                {actualizando ? 'Actualizando…' : 'Actualizar'}
              </Button>
            )}
          </div>
          {actualizadoEn && !error && <p className={layout.ayuda}>{textoActualizado(actualizadoEn, ahora)}</p>}
          {/* Prueba del 9 de diciembre: tres de cinco personas no encontraron "Mis alertas" arriba. Aquí está a la vista. */}
          <Button block variant="secundario" icon={<Icon name="campana" />} onClick={() => navegar('/mis-alertas')}>
            Cambiar o quitar mis alertas
          </Button>
          {centro && !cargando && eventos.length > 1 && (
            <>
              <p className={`${layout.ayuda} ${layout.soloCelular}`}>Desliza para ver los demás</p>
              <p className={`${layout.ayuda} ${layout.soloEscritorio}`}>Del más cercano al más lejano.</p>
            </>
          )}
          {centro && !cargando && eventos.length >= TOPE_EVENTOS && (
            <p className={layout.ayuda}>Mostramos los {TOPE_EVENTOS} eventos más cercanos.</p>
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
          {/* Siempre montado para que los lectores de pantalla anuncien lo que aparezca dentro. */}
          <div role="status" aria-live="polite" aria-atomic="true" className={layout.estadoLista}>
            {anuncio && <p className={layout.soloLector}>{anuncio}</p>}
            {error && (
              <Notice variant="peligro">
                <p>{textoErrorEventos(tipoError, actualizadoEn != null)}</p>
              </Notice>
            )}
          </div>
          {!centro || cargando ? <p role="status">Buscando eventos cerca…</p> : <EventList eventos={eventos} onOpen={abrir} />}
        </main>
      </div>
      <FloatingButton icon={<Icon name="mas" />} onClick={() => navegar('/reportar')}>
        Reportar
      </FloatingButton>
    </div>
  );
}
