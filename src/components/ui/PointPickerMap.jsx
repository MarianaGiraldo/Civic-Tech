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

  // Prueba del 9 de diciembre (P3): movió el mapa sin querer y perdió el punto. Esto lo devuelve a donde empezó.
  function volverAlInicio() {
    mapa.current.setView([center.lat, center.lon], zoom);
  }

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
      <p className={styles.ayuda}>Arrastra el mapa hasta que el pin quede en el lugar.</p>
      <Button block variant="secundario" onClick={confirmar} icon={<Icon name="check" />}>
        {confirmText}
      </Button>
      <Button block variant="texto" onClick={volverAlInicio} icon={<Icon name="ubicacion" />}>
        Volver al punto inicial
      </Button>
    </div>
  );
}
