// Mapa de eventos (Leaflet y teselas de OpenStreetMap). La lista es la vía accesible; el mapa la acompaña.
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Icon } from '../../components/ui/Icon.jsx';
import { gravedad } from '../reportes/gravedades.js';
import styles from './EventMap.module.css';

/** Eventos a esta distancia o menos (m) comparten un solo marcador. */
export const DISTANCIA_AGRUPAR_M = 25;
/** Zoom con el que se abre el mapa y al que vuelve el botón de recentrar. */
const ZOOM_INICIAL = 15;
const ORDEN = { BAJA: 1, MEDIA: 2, ALTA: 3 };

/** Junta los eventos que están en el mismo punto (o a pocos metros) en un solo grupo. */
export function agruparEventos(eventos) {
  const grupos = [];
  for (const evento of eventos) {
    const grupo = grupos.find((g) => L.latLng(g.lat, g.lon).distanceTo([evento.lat, evento.lon]) <= DISTANCIA_AGRUPAR_M);
    if (grupo) grupo.eventos.push(evento);
    else grupos.push({ lat: evento.lat, lon: evento.lon, eventos: [evento] });
  }
  return grupos.map((g) => ({
    ...g,
    gravedad: g.eventos.reduce((max, e) => (ORDEN[e.gravedad] > ORDEN[max] ? e.gravedad : max), 'BAJA'),
  }));
}

const svg = (nombre, tamano) => renderToStaticMarkup(<Icon name={nombre} size={tamano} />);

function marcadorDeEvento(grupo, selectedId) {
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
      iconAnchor: [22, 22],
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
  return caja;
}

export function EventMap({ center, eventos, radio, miUbicacion = false, selectedId, onOpen, label = 'Mapa de eventos cerca' }) {
  const contenedor = useRef(null);
  const mapa = useRef(null);
  const capa = useRef(null);

  useEffect(() => {
    mapa.current = L.map(contenedor.current).setView([center.lat, center.lon], ZOOM_INICIAL);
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
    for (const grupo of agruparEventos(eventos)) {
      const { titulo, icon } = marcadorDeEvento(grupo, selectedId);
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
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        }),
      }).addTo(capa.current);
    }
  }, [eventos, radio, miUbicacion, selectedId, center.lat, center.lon, onOpen]);

  // Botón "Volver a mi ubicación" junto a los controles de zoom. Solo con ubicación real; se
  // deshabilita mientras el mapa ya está centrado en ella.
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
        const actualizar = () => {
          const centrado = mapaActual.getCenter().distanceTo([center.lat, center.lon]) < 3 && mapaActual.getZoom() === ZOOM_INICIAL;
          boton.disabled = centrado;
        };
        L.DomEvent.on(boton, 'click', () => mapaActual.setView([center.lat, center.lon], ZOOM_INICIAL));
        mapaActual.on('moveend zoomend', actualizar);
        barra._limpiar = () => mapaActual.off('moveend zoomend', actualizar);
        actualizar();
        return barra;
      },
      onRemove(m) {
        this.getContainer()._limpiar?.();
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
