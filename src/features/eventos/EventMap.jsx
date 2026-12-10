// Mapa de eventos (Leaflet y teselas de OpenStreetMap). La lista es la vía accesible; el mapa la acompaña.
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useRef, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Icon } from '../../components/ui/Icon.jsx';
import { gravedad } from '../reportes/gravedades.js';
import styles from './EventMap.module.css';

/** Eventos a esta distancia o menos (m) comparten un solo marcador. */
export const DISTANCIA_AGRUPAR_M = 25;
/** Lado (px) del marcador: dos marcadores más cerca que esto en pantalla se tapan y se juntan en uno. */
const TAMANO_MARCADOR_PX = 44;
/** Zoom con el que se abre el mapa y al que vuelve el botón de recentrar. */
const ZOOM_INICIAL = 15;
// jsdom no trae ResizeObserver.
class SinObservador {
  observe() {}
  disconnect() {}
}
const ORDEN = { BAJA: 1, MEDIA: 2, ALTA: 3 };

/** Metros que cubre un píxel del mapa a esa latitud y zoom (proyección Web Mercator). */
export const metrosPorPixel = (lat, zoom) => (156543.03392 * Math.cos((lat * Math.PI) / 180)) / 2 ** zoom;

/**
 * Distancia (m) bajo la cual dos marcadores se tapan en pantalla con ese zoom. Nunca baja de
 * DISTANCIA_AGRUPAR_M: con mucho zoom los marcadores no se tocan, pero los que están en el mismo punto sí.
 */
export const distanciaParaAgrupar = (lat, zoom) => Math.max(DISTANCIA_AGRUPAR_M, metrosPorPixel(lat, zoom) * TAMANO_MARCADOR_PX);

/** Junta los eventos que están en el mismo punto (o a `distanciaM` metros o menos) en un solo grupo. */
export function agruparEventos(eventos, distanciaM = DISTANCIA_AGRUPAR_M) {
  const grupos = [];
  for (const evento of eventos) {
    const grupo = grupos.find((g) => L.latLng(g.lat, g.lon).distanceTo([evento.lat, evento.lon]) <= distanciaM);
    if (grupo) grupo.eventos.push(evento);
    else grupos.push({ lat: evento.lat, lon: evento.lon, eventos: [evento] });
  }
  return grupos.map((g) => ({
    ...g,
    gravedad: g.eventos.reduce((max, e) => (ORDEN[e.gravedad] > ORDEN[max] ? e.gravedad : max), 'BAJA'),
  }));
}

const svg = (nombre, tamano) => renderToStaticMarkup(<Icon name={nombre} size={tamano} escalable={false} />);

function marcadorDeEvento(grupo, selectedId, sobreUsuario) {
  const g = gravedad(grupo.gravedad);
  const unico = grupo.eventos.length === 1 ? grupo.eventos[0] : null;
  const titulo = unico
    ? `${unico.categoria.nombre}, gravedad ${g.texto.toLowerCase()}`
    : `${grupo.eventos.length} eventos aquí, la mayor gravedad es ${g.texto.toLowerCase()}`;
  const seleccionado = grupo.eventos.some((e) => e.id === selectedId);
  const centro = unico ? svg(unico.categoria.icono, 24) : `<span class="${styles.numero}">${grupo.eventos.length}</span>`;
  return {
    titulo,
    icon: L.divIcon({
      className: `${styles.marcador} ${styles[grupo.gravedad]} ${unico ? '' : styles.grupo} ${seleccionado ? styles.seleccionado : ''}`,
      html: `${centro}<span class="${styles.insignia}">${svg(g.icono, 20)}</span>`,
      iconSize: [44, 44],
      // Si el grupo está donde estás, se dibuja encima del punto para que ambos se vean.
      iconAnchor: sobreUsuario ? [22, 60] : [22, 22],
    }),
  };
}

function ventanaDeGrupo(grupo, onOpen, popup) {
  const caja = document.createElement('div');
  caja.className = styles.ventana;
  const titulo = document.createElement('p');
  titulo.className = styles.ventanaTitulo;
  titulo.textContent = `${grupo.eventos.length} eventos aquí`;
  caja.append(titulo);
  const lista = document.createElement('ul');
  lista.className = styles.ventanaLista;
  for (const evento of grupo.eventos) {
    const item = document.createElement('li');
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = styles.ventanaBoton;
    boton.innerHTML = svg(evento.categoria.icono, 24);
    const texto = document.createElement('span');
    texto.textContent = `${evento.categoria.nombre}, gravedad ${gravedad(evento.gravedad).texto.toLowerCase()}`;
    boton.append(texto);
    boton.addEventListener('click', () => {
      popup.close();
      onOpen?.(evento.id);
    });
    item.append(boton);
    lista.append(item);
  }
  caja.append(lista);
  // La lista se desplaza dentro del popup: que la rueda y el arrastre no muevan ni acerquen el mapa.
  L.DomEvent.disableScrollPropagation(caja);
  return caja;
}

export function EventMap({ center, eventos, radio, miUbicacion = false, selectedId, onOpen, label = 'Mapa de eventos cerca' }) {
  const contenedor = useRef(null);
  const mapa = useRef(null);
  const capa = useRef(null);
  const centroActual = useRef(center);
  centroActual.current = center;
  // Con más zoom los marcadores se separan en pantalla: al cambiar el zoom se vuelve a agrupar.
  const [zoom, setZoom] = useState(ZOOM_INICIAL);

  // Encuadra todo el círculo de radio centrado en la ubicación; sin radio, el zoom inicial.
  const encuadrar = useRef(null);
  encuadrar.current = () => {
    const m = mapa.current;
    m.invalidateSize({ pan: false });
    const { x, y } = m.getSize();
    if (radio && x > 0 && y > 0) {
      const limites = L.latLng(center.lat, center.lon).toBounds(radio * 2);
      const opciones = { padding: [16, 16], animate: false };
      m.fitBounds(limites, opciones);
    } else {
      m.setView([center.lat, center.lon], ZOOM_INICIAL, { animate: false });
    }
  };

  useEffect(() => {
    mapa.current = L.map(contenedor.current).setView([center.lat, center.lon], ZOOM_INICIAL);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(mapa.current);
    capa.current = L.layerGroup().addTo(mapa.current);
    mapa.current.on('zoomend', () => setZoom(mapa.current.getZoom()));
    encuadrar.current();
    setZoom(mapa.current.getZoom());
    // El contenedor puede cambiar de tamaño sin que la ventana cambie (diseño, panel, fuentes):
    // se recalcula el tamaño y, si el mapa seguía centrado en la ubicación, se vuelve a encuadrar.
    const observador = new (globalThis.ResizeObserver ?? SinObservador)(() => {
      const m = mapa.current;
      if (!m) return;
      const centrado = m.getCenter().distanceTo([centroActual.current.lat, centroActual.current.lon]) < 3;
      m.invalidateSize();
      if (centrado) encuadrar.current();
    });
    observador.observe(contenedor.current);
    return () => {
      observador.disconnect();
      mapa.current.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Al cambiar la ubicación o el radio, el mapa vuelve a encuadrar el círculo.
  useEffect(() => {
    encuadrar.current();
  }, [center.lat, center.lon, radio]);

  useEffect(() => {
    capa.current.clearLayers();
    if (radio) {
      L.circle([center.lat, center.lon], { radius: radio, className: styles.radio, interactive: false }).addTo(capa.current);
    }
    for (const grupo of agruparEventos(eventos, distanciaParaAgrupar(center.lat, zoom))) {
      const sobreUsuario = miUbicacion && L.latLng(grupo.lat, grupo.lon).distanceTo([center.lat, center.lon]) <= DISTANCIA_AGRUPAR_M;
      const { titulo, icon } = marcadorDeEvento(grupo, selectedId, sobreUsuario);
      // Los eventos van por encima del punto de tu ubicación para que el contador siempre se lea.
      const marcador = L.marker([grupo.lat, grupo.lon], { title: titulo, alt: titulo, keyboard: true, icon, zIndexOffset: 1000 });
      if (grupo.eventos.length === 1) {
        if (onOpen) marcador.on('click', () => onOpen(grupo.eventos[0].id));
      } else {
        const popup = L.popup({ closeButton: true, className: styles.popup });
        popup.setContent(ventanaDeGrupo(grupo, onOpen, popup));
        marcador.bindPopup(popup);
      }
      marcador.addTo(capa.current);
    }
    // Tu ubicación va debajo de los eventos y no bloquea los toques sobre ellos.
    if (miUbicacion) {
      L.marker([center.lat, center.lon], {
        interactive: false,
        keyboard: false,
        zIndexOffset: 0,
        icon: L.divIcon({
          className: styles.yo,
          html: `<span role="img" aria-label="Tu ubicación" class="${styles.yoPunto}"></span>`,
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        }),
      }).addTo(capa.current);
    }
  }, [eventos, radio, miUbicacion, selectedId, center.lat, center.lon, onOpen, zoom]);

  // Botón "Volver a mi ubicación" junto a los controles de zoom. Solo con ubicación real y siempre
  // visible y activo (un botón deshabilitado se confunde con que no existe).
  useEffect(() => {
    if (!miUbicacion) return undefined;
    const mapaActual = mapa.current;
    const Recentrar = L.Control.extend({
      onAdd() {
        const barra = L.DomUtil.create('div', `leaflet-bar ${styles.recentrar}`);
        const boton = L.DomUtil.create('button', styles.recentrarBoton, barra);
        boton.type = 'button';
        boton.setAttribute('aria-label', 'Volver a mi ubicación');
        boton.title = 'Volver a mi ubicación';
        boton.innerHTML = svg('objetivo', 24);
        L.DomEvent.disableClickPropagation(barra);
        L.DomEvent.on(boton, 'click', () => encuadrar.current());
        return barra;
      },
      onRemove(m) {
        return m;
      },
    });
    const control = new Recentrar({ position: 'topleft' }).addTo(mapaActual);
    return () => control.remove();
  }, [miUbicacion, center.lat, center.lon]);

  return (
    <div className={styles.contenedor}>
      <div ref={contenedor} className={styles.mapa} role="region" aria-label={label} />
      {miUbicacion && (
        <p className={styles.leyenda}>
          <span className={styles.leyendaPunto} aria-hidden="true" /> Tu ubicación
        </p>
      )}
    </div>
  );
}
