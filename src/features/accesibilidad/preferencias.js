// Preferencias de accesibilidad de la app (RNF-10). Se guardan solo en este celular: no van al servidor.
// La app ya sigue el tamaño de texto y el contraste del sistema; esto los aumenta solo para Civic Tech.
const CLAVE = 'civic-tech.accesibilidad';

export const TAMANOS = [
  { valor: 'normal', texto: 'Normal' },
  { valor: 'grande', texto: 'Grande' },
  { valor: 'muy-grande', texto: 'Muy grande' },
];

export const PREFERENCIAS_INICIALES = { texto: 'normal', contraste: false };

export function leerPreferencias() {
  try {
    const guardadas = JSON.parse(localStorage.getItem(CLAVE) ?? 'null');
    if (!guardadas) return PREFERENCIAS_INICIALES;
    return {
      texto: TAMANOS.some((t) => t.valor === guardadas.texto) ? guardadas.texto : 'normal',
      contraste: guardadas.contraste === true,
    };
  } catch {
    return PREFERENCIAS_INICIALES;
  }
}

/** Pone los atributos que leen tokens.css y base.css en <html>. */
export function aplicarPreferencias({ texto, contraste }) {
  const raiz = document.documentElement;
  if (texto === 'normal') delete raiz.dataset.texto;
  else raiz.dataset.texto = texto;
  if (contraste) raiz.dataset.contraste = 'alto';
  else delete raiz.dataset.contraste;
}

export function guardarPreferencias(preferencias) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(preferencias));
  } catch {
    // Sin almacenamiento (modo privado): se aplican igual mientras la app esté abierta.
  }
  aplicarPreferencias(preferencias);
}
