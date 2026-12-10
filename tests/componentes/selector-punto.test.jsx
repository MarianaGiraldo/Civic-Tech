// Selector de punto en el mapa. Prueba del 9 de diciembre (P3): movió el mapa sin querer y perdió el punto.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PointPickerMap } from '../../src/components/ui/PointPickerMap.jsx';

describe('PointPickerMap', () => {
  it('explica cómo marcar el punto y deja volver al punto inicial', async () => {
    const onConfirm = vi.fn();
    render(<PointPickerMap center={{ lat: 4.6386, lon: -74.0849 }} label="Mapa para marcar dónde pasó" onConfirm={onConfirm} />);

    expect(screen.getByText('Arrastra el mapa hasta que el pin quede en el lugar.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Volver al punto inicial' }));
    await userEvent.click(screen.getByRole('button', { name: 'Usar este punto' }));

    const [{ lat, lon }] = onConfirm.mock.calls[0];
    expect(lat).toBeCloseTo(4.6386, 4);
    expect(lon).toBeCloseTo(-74.0849, 4);
  });
});
