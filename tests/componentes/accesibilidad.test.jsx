// Panel de Accesibilidad (RNF-10). Pedido después de las pruebas con usuarios del 9 de diciembre.
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { AccesibilidadBoton } from '../../src/features/accesibilidad/AccesibilidadBoton.jsx';
import { aplicarPreferencias, leerPreferencias } from '../../src/features/accesibilidad/preferencias.js';
import { IosInstallGuide, versionDeSafari } from '../../src/features/alertas/IosInstallGuide.jsx';

const raiz = document.documentElement;

afterEach(() => aplicarPreferencias({ texto: 'normal', contraste: false }));

async function abrirPanel() {
  render(<AccesibilidadBoton />);
  await userEvent.click(screen.getByRole('button', { name: 'Accesibilidad' }));
  return screen.getByRole('dialog', { name: 'Accesibilidad' });
}

describe('Panel de Accesibilidad', () => {
  it('el botón tiene el texto a la vista y abre el panel', async () => {
    render(<AccesibilidadBoton />);
    const boton = screen.getByRole('button', { name: 'Accesibilidad' });
    expect(boton).toHaveTextContent('Accesibilidad');
    expect(boton).not.toHaveAttribute('aria-label');

    await userEvent.click(boton);
    expect(screen.getByRole('dialog', { name: 'Accesibilidad' })).toBeInTheDocument();
  });

  it('dice que la app ya usa la configuración del celular', async () => {
    const panel = await abrirPanel();
    expect(within(panel).getByText(/ya usa el tamaño de letra y el contraste que tengas en los ajustes de tu celular/)).toBeInTheDocument();
    expect(within(panel).getByRole('radio', { name: 'Normal' })).toBeChecked();
  });

  it('cambia el tamaño de la letra y lo recuerda', async () => {
    const panel = await abrirPanel();
    await userEvent.click(within(panel).getByRole('radio', { name: 'Muy grande' }));

    expect(raiz.dataset.texto).toBe('muy-grande');
    expect(leerPreferencias().texto).toBe('muy-grande');

    await userEvent.click(within(panel).getByRole('radio', { name: 'Normal' }));
    expect(raiz.dataset.texto).toBeUndefined();
  });

  it('activa los colores de alto contraste y lo recuerda', async () => {
    const panel = await abrirPanel();
    const interruptor = within(panel).getByRole('switch', { name: /Colores de alto contraste/ });
    await userEvent.click(interruptor);

    expect(interruptor).toBeChecked();
    expect(raiz.dataset.contraste).toBe('alto');
    expect(leerPreferencias().contraste).toBe(true);
  });

  it('"Listo" cierra el panel y devuelve el foco al botón', async () => {
    const panel = await abrirPanel();
    await userEvent.click(within(panel).getByRole('button', { name: 'Listo' }));

    expect(screen.queryByRole('dialog', { name: 'Accesibilidad' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Accesibilidad' })).toHaveFocus();
  });

  it('ignora preferencias guardadas que no son válidas', () => {
    localStorage.setItem('civic-tech.accesibilidad', '{"texto":"gigante","contraste":"si"}');
    expect(leerPreferencias()).toEqual({ texto: 'normal', contraste: false });
    localStorage.setItem('civic-tech.accesibilidad', 'no es json');
    expect(leerPreferencias()).toEqual({ texto: 'normal', contraste: false });
  });
});

describe('Guía de iPhone según la versión de Safari', () => {
  const IOS_26 = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 Version/26.0 Mobile/15E148 Safari/604.1';
  const IOS_17 = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Version/17.5 Mobile/15E148 Safari/604.1';

  it('reconoce iOS 26 por la versión de Safari, aunque el sistema diga 18_6', () => {
    expect(versionDeSafari(IOS_26)).toBe('nuevo');
    expect(versionDeSafari(IOS_17)).toBe('anterior');
    expect(versionDeSafari('sin versión')).toBe('nuevo');
  });

  it('en iOS 26 muestra primero el menú y "Ver más", y deja ver los pasos anteriores', () => {
    Object.defineProperty(navigator, 'userAgent', { value: IOS_26, configurable: true });
    render(<IosInstallGuide />);

    expect(screen.getByText('2. Abre el menú y toca Compartir')).toBeVisible();
    expect(screen.getByText(/Toca “Ver más” y elige “Agregar a inicio”/)).toBeVisible();
    expect(screen.getByText('¿Tu iPhone se ve distinto? Pasos para iOS 18 o anterior')).toBeInTheDocument();
    delete navigator.userAgent;
  });

  it('en iOS 18 o anterior muestra primero el botón Compartir de la barra', () => {
    Object.defineProperty(navigator, 'userAgent', { value: IOS_17, configurable: true });
    render(<IosInstallGuide />);

    expect(screen.getByText('2. Toca Compartir')).toBeVisible();
    expect(screen.getByText('¿Tu iPhone se ve distinto? Pasos para iOS 26 o más nuevo')).toBeInTheDocument();
    delete navigator.userAgent;
  });
});
