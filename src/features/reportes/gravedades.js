// La gravedad siempre se muestra con ícono y texto (RNF-10).
export const GRAVEDADES = [
  { valor: 'BAJA', texto: 'Baja', icono: 'gravedad-baja' },
  { valor: 'MEDIA', texto: 'Media', icono: 'gravedad-media' },
  { valor: 'ALTA', texto: 'Alta', icono: 'gravedad-alta' },
];

export const gravedad = (valor) => GRAVEDADES.find((g) => g.valor === valor);
