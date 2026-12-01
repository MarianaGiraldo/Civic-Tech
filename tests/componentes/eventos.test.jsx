// US-17: inicio con mapa y lista, y detalle del evento.
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '../../src/App.jsx';
import { conConsentimientoAceptado, usarApiFalsa } from './api-falsa.js';
import { usarGpsFalso } from './gps-falso.js';

const hace = (min) => new Date(Date.now() - min * 60_000).toISOString();
const categoria = (codigo, nombre, icono) => ({ codigo, nombre, icono, muestra_123: codigo === 'incendio' });

const EVENTOS = [
  { id: 'e1', categoria: categoria('accidente_transito', 'Accidente de tránsito', 'auto'), gravedad: 'ALTA', estado: 'ACTIVO', lat: 4.6, lon: -74.08, distancia_m: 40, contador: 3, creado_en: hace(5), vence_en: hace(-55) },
  { id: 'e2', categoria: categoria('infraestructura', 'Infraestructura', 'cono'), gravedad: 'BAJA', estado: 'ACTIVO', lat: 4.61, lon: -74.08, distancia_m: 620, contador: 1, creado_en: hace(30), vence_en: hace(-30) },
];

const detalle = (cambios = {}) => ({
  ...EVENTOS[0],
  vencido_en: null,
  motivo_vencimiento: null,
  mi_confirmacion: null,
  ...cambios,
});

function abrir(ruta, rutas = {}) {
  conConsentimientoAceptado();
  const llamadas = usarApiFalsa({ 'GET /eventos': () => EVENTOS, 'GET /eventos/:id': () => detalle(), ...rutas });
  window.history.replaceState(null, '', ruta);
  render(<App />);
  return llamadas;
}

describe('HomePage (US-17)', () => {
  it('pide los eventos alrededor del GPS y los lista en el orden del servidor', async () => {
    usarGpsFalso({ lat: 4.6381, lon: -74.084, precision: 10 });
    const llamadas = abrir('/');

    const lista = await screen.findByRole('list', { name: 'Eventos activos cerca' });

    const consulta = llamadas.find((l) => l.ruta === '/eventos').url.searchParams;
    expect(Object.fromEntries(consulta)).toEqual({ lat: '4.6381', lon: '-74.084', radio: '1000' });
    const tarjetas = within(lista).getAllByRole('link');
    expect(tarjetas.map((t) => t.textContent)).toEqual([
      expect.stringContaining('Accidente de tránsito'),
      expect.stringContaining('Infraestructura'),
    ]);
    expect(within(tarjetas[0]).getByText('A 40 m · hace 5 min')).toBeInTheDocument();
    expect(within(tarjetas[0]).getByText('3 vecinos lo confirmaron')).toBeInTheDocument();
    expect(tarjetas[1]).toHaveTextContent('A 620 m');
    expect(screen.getByRole('heading', { name: '2 eventos cerca de ti' })).toBeInTheDocument();
  });

  it('la gravedad se muestra con ícono y texto', async () => {
    usarGpsFalso();
    abrir('/');

    const lista = await screen.findByRole('list', { name: 'Eventos activos cerca' });

    const insignia = within(lista).getByText('Gravedad alta');
    expect(insignia.querySelector('svg')).not.toBeNull();
    expect(within(lista).getByText('Gravedad baja')).toBeInTheDocument();
  });

  it('al tocar una tarjeta abre el detalle', async () => {
    usarGpsFalso();
    abrir('/');

    await userEvent.click(await screen.findByRole('link', { name: /Infraestructura/ }));

    expect(window.location.pathname).toBe('/eventos/e2');
    expect(await screen.findByRole('heading', { name: 'Accidente de tránsito' })).toBeInTheDocument();
  });

  it('sin GPS muestra el centro de Bogotá y lo explica', async () => {
    usarGpsFalso({ error: 1 });
    const llamadas = abrir('/');

    expect(await screen.findByText(/No tenemos tu ubicación/)).toBeInTheDocument();
    await screen.findByRole('list', { name: 'Eventos activos cerca' });
    expect(llamadas.find((l) => l.ruta === '/eventos').url.searchParams.get('lat')).toBe('4.5981');
  });

  it('sin eventos lo dice', async () => {
    usarGpsFalso();
    abrir('/', { 'GET /eventos': () => [] });

    expect(await screen.findByText(/No hay eventos activos cerca/)).toBeInTheDocument();
  });

  it('el botón Reportar lleva al reporte', async () => {
    usarGpsFalso();
    abrir('/');

    await userEvent.click(await screen.findByRole('button', { name: 'Reportar' }));

    expect(window.location.pathname).toBe('/reportar');
  });
});

describe('EventDetailPage (US-17)', () => {
  it('muestra categoría, gravedad con ícono y texto, y el contador', async () => {
    abrir('/eventos/e1');

    expect(await screen.findByRole('heading', { name: 'Accidente de tránsito' })).toBeInTheDocument();
    expect(screen.getByText('Gravedad alta').querySelector('svg')).not.toBeNull();
    expect(screen.getByText('3 vecinos lo confirmaron')).toBeInTheDocument();
  });

  it('con gravedad Alta muestra el aviso del 123 (pantalla 10)', async () => {
    abrir('/eventos/e1');

    expect(await screen.findByRole('heading', { name: 'Para que vengan los bomberos o la policía, llama tú al 123' })).toBeInTheDocument();
    expect(screen.getByText('Esta app solo avisa a tus vecinos.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Llamar directamente al 123' })).toHaveAttribute('href', 'tel:123');
  });

  it('sin gravedad Alta ni categoría del 123 pide confirmar sin ponerse en riesgo (pantallas 17 y 18)', async () => {
    abrir('/eventos/e2', { 'GET /eventos/:id': () => detalle({ ...EVENTOS[1] }) });

    expect(
      await screen.findByText('Información compartida por tus vecinos. Confirma solo si puedes verlo sin ponerte en riesgo.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Llamar directamente al 123' })).not.toBeInTheDocument();
  });

  it('un evento VENCIDO carga y dice que ya no está activo', async () => {
    abrir('/eventos/e1', {
      'GET /eventos/:id': () => detalle({ estado: 'VENCIDO', motivo_vencimiento: 'sin_confirmaciones', vencido_en: hace(1) }),
    });

    expect(await screen.findByRole('heading', { name: 'Este evento ya no está activo' })).toBeInTheDocument();
  });

  it('un id que no existe muestra que el evento no existe', async () => {
    abrir('/eventos/no-existe', { 'GET /eventos/:id': () => [404, { error: 'El evento no existe' }] });

    expect(await screen.findByRole('heading', { name: 'Este evento no existe' })).toBeInTheDocument();
  });

  it('el botón Atrás tiene nombre accesible', async () => {
    abrir('/eventos/e1');

    expect(await screen.findByRole('button', { name: 'Atrás' })).toBeInTheDocument();
  });
});

describe('EventConfirmation (US-24)', () => {
  const confirmaciones = (llamadas) => llamadas.filter((l) => l.metodo === 'PUT');

  it('muestra los dos botones y marca la confirmación actual', async () => {
    abrir('/eventos/e1', { 'GET /eventos/:id': () => detalle({ mi_confirmacion: 'sigue_ahi' }) });

    expect(await screen.findByRole('button', { name: 'Ya confirmaste que sigue ahí' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Ya no está' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('"Sigue ahí" manda el PUT y actualiza el contador', async () => {
    const llamadas = abrir('/eventos/e1', {
      'PUT /eventos/:id/confirmacion': () => ({ estado: 'ACTIVO', contador: 4, vence_en: hace(-60), mi_confirmacion: 'sigue_ahi' }),
    });

    await userEvent.click(await screen.findByRole('button', { name: 'Sigue ahí' }));

    expect(confirmaciones(llamadas)[0]).toMatchObject({ ruta: '/eventos/e1/confirmacion', cuerpo: { tipo: 'sigue_ahi' } });
    expect(await screen.findByText('4 vecinos lo confirmaron')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ya confirmaste que sigue ahí' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Gracias por confirmar')).toBeInTheDocument();
    expect(screen.getByText('Tu confirmación no genera notificaciones repetidas.')).toBeInTheDocument();
  });

  it('después de "Ya no está" muestra el texto validado y el evento sigue en pantalla', async () => {
    abrir('/eventos/e1', {
      'PUT /eventos/:id/confirmacion': () => ({ estado: 'ACTIVO', contador: 2, vence_en: hace(-60), mi_confirmacion: 'ya_no_esta' }),
    });

    await userEvent.click(await screen.findByRole('button', { name: 'Ya no está' }));

    expect(await screen.findByText('Gracias por avisar')).toBeInTheDocument();
    expect(screen.getByText(/Si otro vecino también lo confirma, dejamos de mostrarlo en el mapa\./)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '¿Qué ves ahora?' })).toBeInTheDocument();
  });

  it('si con su "Ya no está" el evento vence, lo muestra vencido con el motivo y quita los botones', async () => {
    let vencido = false;
    abrir('/eventos/e1', {
      'GET /eventos/:id': () =>
        vencido ? detalle({ estado: 'VENCIDO', motivo_vencimiento: 'ya_no_esta', mi_confirmacion: 'ya_no_esta' }) : detalle(),
      'PUT /eventos/:id/confirmacion': () => {
        vencido = true;
        return { estado: 'VENCIDO', contador: 1, vence_en: hace(-60), mi_confirmacion: 'ya_no_esta' };
      },
    });

    await userEvent.click(await screen.findByRole('button', { name: 'Ya no está' }));

    expect(await screen.findByRole('heading', { name: 'Este evento ya no está activo' })).toBeInTheDocument();
    expect(screen.getByText(/Dos vecinos confirmaron que ya no está/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sigue ahí' })).not.toBeInTheDocument();
  });

  it('con 410 vuelve a cargar el evento y lo muestra vencido', async () => {
    let vencido = false;
    abrir('/eventos/e1', {
      'GET /eventos/:id': () => (vencido ? detalle({ estado: 'VENCIDO', motivo_vencimiento: 'sin_confirmaciones' }) : detalle()),
      'PUT /eventos/:id/confirmacion': () => {
        vencido = true;
        return [410, { error: 'Este evento ya no está activo' }];
      },
    });

    await userEvent.click(await screen.findByRole('button', { name: 'Sigue ahí' }));

    expect(await screen.findByRole('heading', { name: 'Este evento ya no está activo' })).toBeInTheDocument();
  });

  it('un evento vencido no muestra los botones', async () => {
    abrir('/eventos/e1', { 'GET /eventos/:id': () => detalle({ estado: 'VENCIDO', motivo_vencimiento: 'ya_no_esta' }) });

    await screen.findByRole('heading', { name: 'Este evento ya no está activo' });
    expect(screen.queryByRole('button', { name: 'Ya no está' })).not.toBeInTheDocument();
  });
});
