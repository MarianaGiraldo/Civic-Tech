// US-10: aviso de privacidad y consentimiento (pantallas 01 y 02).
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../../src/App.jsx';
import { AVISO, usarApiFalsa } from './api-falsa.js';

describe('ConsentPage', () => {
  it('la primera vez muestra el aviso con responsable, finalidad, derechos, canal y la línea validada', async () => {
    usarApiFalsa();

    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Tu barrio, mejor informado.' })).toBeInTheDocument();
    expect(screen.getByText('Paso 1 de 2')).toBeInTheDocument();

    expect(await screen.findByText('Guardamos tu zona aproximada y la puedes borrar')).toBeInTheDocument();
    for (const titulo of ['Responsable de los datos', 'Para qué usamos tus datos', 'Tus derechos', 'Consultas y reclamos']) {
      expect(screen.getByRole('heading', { name: titulo })).toBeInTheDocument();
    }
  });

  it('sin consentimiento no pide el GPS ni las notificaciones', async () => {
    usarApiFalsa();
    const gps = vi.fn();
    const permiso = vi.fn();
    vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition: gps, watchPosition: gps } });
    vi.stubGlobal('Notification', { permission: 'default', requestPermission: permiso });

    render(<App />);
    await screen.findByRole('button', { name: 'Aceptar' });

    expect(gps).not.toHaveBeenCalled();
    expect(permiso).not.toHaveBeenCalled();
  });

  it('al aceptar registra el consentimiento con la versión vista y pasa a activar alertas', async () => {
    const llamadas = usarApiFalsa();
    render(<App />);

    await userEvent.click(await screen.findByRole('button', { name: 'Aceptar' }));

    expect(llamadas.find((l) => l.metodo === 'POST')).toMatchObject({
      ruta: '/consentimientos',
      cuerpo: { version_aviso: AVISO.version, aceptado: true },
    });
    expect(window.location.pathname).toBe('/alertas/activar');
    expect(localStorage.getItem('civic-tech.consentimiento')).toBe(AVISO.version);
  });

  it('al rechazar registra el rechazo y muestra la pantalla 02 con el botón para llamar al 123', async () => {
    const llamadas = usarApiFalsa();
    render(<App />);

    await userEvent.click(await screen.findByRole('button', { name: 'Rechazar' }));

    expect(llamadas.find((l) => l.metodo === 'POST')).toMatchObject({
      ruta: '/consentimientos',
      cuerpo: { version_aviso: AVISO.version, aceptado: false },
    });
    expect(screen.getByRole('heading', { name: 'No activamos Civic Tech' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Llamar al 123' })).toHaveAttribute('href', 'tel:123');
    expect(localStorage.getItem('civic-tech.consentimiento')).toBeNull();
  });

  it('desde la pantalla de rechazo se vuelve al aviso', async () => {
    usarApiFalsa();
    render(<App />);

    await userEvent.click(await screen.findByRole('button', { name: 'Rechazar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Volver a privacidad' }));

    expect(screen.getByRole('button', { name: 'Aceptar' })).toBeInTheDocument();
  });

  it('si ya aceptó esta versión no vuelve a mostrar el aviso', async () => {
    usarApiFalsa();
    localStorage.setItem('civic-tech.consentimiento', AVISO.version);

    render(<App />);

    expect(await screen.findByRole('heading', { name: /cerca de ti/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Aceptar' })).not.toBeInTheDocument();
  });

  it('si el aviso cambió de versión lo vuelve a mostrar', async () => {
    usarApiFalsa();
    localStorage.setItem('civic-tech.consentimiento', 'version-vieja');

    render(<App />);

    expect(await screen.findByRole('button', { name: 'Aceptar' })).toBeInTheDocument();
  });
});
