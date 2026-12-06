// Mapa para marcar o confirmar un punto (Leaflet con teselas de OpenStreetMap).
// El punto es el centro del mapa: la persona arrastra el mapa bajo el pin y toca el botón.
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { Button } from './Button.jsx';
import { Icon } from './Icon.jsx';
import styles from './PointPickerMap.module.css';

export function PointPickerMap({ center, zoom = 17, label, confirmText = 'Usar este punto', onConfirm }) {
  const contenedor = useRef(null);
  const mapa = useRef(null);

  useEffect(() => {
    // Sin animaciones de zoom si el sistema pide reducir movimiento.
    const animar = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    mapa.current = L.map(contenedor.current, {
      zoomControl: true,
      attributionControl: true,
      zoomAnimation: animar,
      fadeAnimation: animar,
      markerZoomAnimation: animar,
    }).setView(
      [center.lat, center.lon],
      zoom,
    );
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(mapa.current);
    return () => mapa.current.remove();
    // El centro inicial se toma una sola vez: después manda lo que la persona mueva.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function confirmar() {
    const { lat, lng } = mapa.current.getCenter();
    onConfirm({ lat, lon: lng });
  }

  return (
    <div className={styles.selector}>
      <div className={styles.marco}>
        <div ref={contenedor} className={styles.mapa} role="application" aria-label={label} />
        <span className={styles.pin} aria-hidden="true">
          <Icon name="ubicacion" size={40} />
        </span>
      </div>
      <Button block variant="secundario" onClick={confirmar} icon={<Icon name="check" />}>
        {confirmText}
      </Button>
    </div>
  );
}
