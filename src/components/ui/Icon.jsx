// Íconos del sistema de diseño (Figma "Icono/…"), dibujados en 24 × 24 con trazo.
// Decorativos por defecto (aria-hidden); con `label` se anuncian.
const TRAZOS = {
  auto: 'M5 17h14v-5l-2-5H7l-2 5v5Zm0 0v2m14-2v2M5 12h14M8 14.5h.01M16 14.5h.01',
  'escudo-alerta': 'M12 3 5 6v5c0 4.5 3 8.5 7 10 4-1.5 7-5.5 7-10V6l-7-3Zm0 5v5m0 3h.01',
  cono: 'M9 4h6l4 15H5L9 4Zm-1.5 7h9M6.3 15h11.4M3 19h18',
  'corazon-pulso': 'M12 20s-8-4.5-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.5 12 20 12 20ZM4.5 12H9l1.5-2.5 2 5 1.5-2.5h5',
  llama: 'M12 21c-3.9 0-7-2.7-7-6.5 0-3.4 2.5-5.4 3.5-8.5 1.5 1.5 2 3 2 4.5C12 8 13 5.5 12.5 3c3.5 2 6.5 6 6.5 11.5 0 3.8-3.1 6.5-7 6.5Z',
  telefono: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z',
  'gravedad-baja': 'M12 5v14m0 0-5-5m5 5 5-5',
  'gravedad-media': 'M12 3 2 20h20L12 3Zm0 6v5m0 3h.01',
  'gravedad-alta': 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 5v6m0 4h.01',
  ubicacion: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  objetivo: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-6v3m0 14v3M2 12h3m14 0h3',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  cerrar: 'M6 6l12 12M18 6 6 18',
  atras: 'M15 5l-7 7 7 7',
  campana: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4l2-2Zm4 4h4',
  lista: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  mapa: 'm3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2V6Zm6-2v14m6-12v14',
  mas: 'M12 5v14M5 12h14',
  info: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 9v6m0-10h.01',
  'sin-conexion': 'M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0M12 19h.01M3 3l18 18',
  basura: 'M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3',
  compartir: 'M12 3v12m0-12-4 4m4-4 4 4M5 13v6h14v-6',
  refrescar: 'M20 11a8 8 0 0 0-14.5-4M4 4v4h4M4 13a8 8 0 0 0 14.5 4M20 20v-4h-4',
  candado: 'M6 11h12v10H6V11Zm2 0V8a4 4 0 1 1 8 0v3',
  accesibilidad: 'M12 2.5a1.75 1.75 0 1 0 0 3.5 1.75 1.75 0 0 0 0-3.5ZM4.5 8.5 12 10l7.5-1.5M12 10v4.5m0 0L9 21m3-6.5L15 21',
};

/**
 * `size` en px con el texto del celular al 100 %. El ícono crece con el tamaño de texto del celular (rem, RNF-10):
 * en la revisión de baja visión los íconos se quedaban pequeños al lado del texto grande. Los marcadores del mapa
 * pasan `escalable={false}` porque Leaflet los ubica con medidas fijas.
 */
export function Icon({ name, label, size = 24, escalable = true, className }) {
  const d = TRAZOS[name];
  if (!d) return null;
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={escalable ? { width: `${size / 16}rem`, height: `${size / 16}rem`, flexShrink: 0 } : undefined}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <path d={d} />
    </svg>
  );
}
