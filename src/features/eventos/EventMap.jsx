// Mapa de eventos (Leaflet y teselas de OpenStreetMap). La lista es la vía accesible; el mapa la acompaña.
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { gravedad } from '../reportes/gravedades.js';
import styles from './EventMap.module.css';

export function EventMap({ center, eventos, radio, miUbicacion = false, selectedId, onOpen, label = 'Mapa de eventos cerca' }) {
  const contenedor = useRef(null);
  const mapa = useRef(null);
  const capa = useRef(null);

  useEffect(() => {
    mapa.current = L.map(contenedor.current).setView([center.lat, center.lon], 15);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(mapa.current);
    capa.current = L.layerGroup().addTo(mapa.current);
    return () => mapa.current.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    mapa.current.setView([center.lat, center.lon]);
  }, [center.lat, center.lon]);

  useEffect(() => {
    capa.current.clearLayers();
    if (radio) {
      L.circle([center.lat, center.lon], { radius: radio, className: styles.radio, interactive: false }).addTo(capa.current);
    }
    if (miUbicacion) {
      L.circleMarker([center.lat, center.lon], { radius: 7, className: styles.yo, interactive: false }).addTo(capa.current);
    }
    for (const evento of eventos) {
      const titulo = `${evento.categoria.nombre}, gravedad ${gravedad(evento.gravedad).texto.toLowerCase()}`;
      const marcador = L.marker([evento.lat, evento.lon], {
        title: titulo,
        alt: titulo,
        keyboard: true,
        icon: L.divIcon({
          className: `${styles.marcador} ${styles[evento.gravedad]} ${evento.id === selectedId ? styles.seleccionado : ''}`,
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        }),
      });
      if (onOpen) marcador.on('click', () => onOpen(evento.id));
      marcador.addTo(capa.current);
    }
  }, [eventos, radio, miUbicacion = false, selectedId, center.lat, center.lon, onOpen]);

  return <div ref={contenedor} className={styles.mapa} role="region" aria-label={label} />;
}
