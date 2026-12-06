import { plataforma } from '../../api/cliente.js';

/** ¿La PWA está abierta desde la pantalla de inicio? En iPhone es la única forma de recibir push. */
export function enModoStandalone() {
  return navigator.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches === true;
}

/** iPhone o iPad con la app abierta en Safari (no desde la pantalla de inicio): no puede recibir push. */
export const iosSinInstalar = () => plataforma() === 'ios' && !enModoStandalone();
