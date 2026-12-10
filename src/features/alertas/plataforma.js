import { plataforma } from '../../api/cliente.js';

/** ¿La PWA está abierta desde la pantalla de inicio? En iPhone es la única forma de recibir push. */
export function enModoStandalone() {
  return navigator.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches === true;
}

/** iPhone o iPad con la app abierta en Safari (no desde la pantalla de inicio): no puede recibir push. */
export const iosSinInstalar = () => plataforma() === 'ios' && !enModoStandalone();

/**
 * Sistema del dispositivo, para la ayuda de la alerta de prueba: 'android', 'ios', 'windows' u 'otro'.
 * Cada sistema bloquea o retrasa las notificaciones en un sitio distinto de sus ajustes.
 */
export function sistemaParaAyuda() {
  const sistema = plataforma();
  if (sistema !== 'otro') return sistema;
  return /windows/i.test(navigator.userAgent) ? 'windows' : 'otro';
}
