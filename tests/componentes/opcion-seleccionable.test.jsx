// Opción seleccionable (radios de categoría, gravedad y radio de alertas). RNF-10: la selección no depende del color.
import { readFileSync } from 'node:fs';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { RadiusPicker } from '../../src/features/alertas/RadiusPicker.jsx';
import { CategoryPicker } from '../../src/features/reportes/CategoryPicker.jsx';
import { SeverityPicker } from '../../src/features/reportes/SeverityPicker.jsx';

const css = readFileSync('src/components/ui/OpcionSeleccionable.module.css', 'utf8');
const regla = (selector) => css.match(new RegExp(`${selector.replace(/[().:[\]]/g, '\\$&')}\\s*\\{([^}]*)\\}`))?.[1] ?? '';

const CATEGORIAS = [
  { id: 1, codigo: 'seguridad', nombre: 'Seguridad', icono: 'seguridad' },
  { id: 2, codigo: 'incendio', nombre: 'Incendio', icono: 'incendio' },
];

function Radio({ deshabilitado }) {
  const [valor, setValor] = useState(500);
  return <RadiusPicker value={valor} onChange={setValor} disabled={deshabilitado} />;
}

const marcaDe = (radio) => radio.closest('label').querySelector('[aria-hidden="true"]');

describe('OpcionSeleccionable', () => {
  it('el selector de radio usa radios nativos en un fieldset con leyenda y cada opción lleva su marca de check', () => {
    render(<Radio />);
    const grupo = screen.getByRole('group', { name: 'Radio para recibir alertas' });
    expect(grupo.tagName).toBe('FIELDSET');
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(3);
    for (const radio of radios) {
      expect(radio).toHaveAccessibleName();
      expect(marcaDe(radio).querySelector('svg')).not.toBeNull();
    }
  });

  it('al elegir otro radio cambia el estado marcado y se mueve con las flechas', async () => {
    const usuario = userEvent.setup();
    render(<Radio />);
    expect(screen.getByRole('radio', { name: '500 m' })).toBeChecked();
    await usuario.click(screen.getByRole('radio', { name: '1 km' }));
    expect(screen.getByRole('radio', { name: '1 km' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '500 m' })).not.toBeChecked();
    await usuario.keyboard('{ArrowLeft}');
    expect(screen.getByRole('radio', { name: '500 m' })).toBeChecked();
  });

  it('con el grupo deshabilitado los radios quedan deshabilitados y el valor se conserva', () => {
    render(<Radio deshabilitado />);
    for (const radio of screen.getAllByRole('radio')) expect(radio).toBeDisabled();
    expect(screen.getByRole('radio', { name: '500 m' })).toBeChecked();
  });

  it('categoría y gravedad usan la misma opción: marca de check y error ligado al grupo', () => {
    render(
      <>
        <CategoryPicker categorias={CATEGORIAS} value={2} onChange={() => {}} error="Elige una categoría" />
        <SeverityPicker value={null} onChange={() => {}} error="Elige la gravedad" />
      </>,
    );
    for (const radio of screen.getAllByRole('radio')) {
      expect(marcaDe(radio)).not.toBeNull();
      expect(radio).toHaveAttribute('aria-invalid', 'true');
    }
    expect(screen.getByRole('radio', { name: 'Incendio' })).toBeChecked();
    expect(screen.getAllByRole('alert').map((a) => a.textContent)).toEqual(
      expect.arrayContaining([expect.stringContaining('Elige una categoría'), expect.stringContaining('Elige la gravedad')]),
    );
  });

  it('el CSS marca la opción seleccionada con borde de 4 px y check, y no solo con color', () => {
    const seleccionada = regla('.opcion:has(input:checked)');
    expect(seleccionada).toMatch(/box-shadow:\s*inset 0 0 0 2px/);
    expect(seleccionada).toMatch(/font:\s*var\(--tipo-cuerpo-fuerte\)/);
    expect(regla('.opcion:has(input:checked) .marca')).toMatch(/display:\s*flex/);
    expect(regla('.marca')).toMatch(/display:\s*none/);
    expect(regla('.opcion:has(input:focus-visible)')).toMatch(/outline:\s*3px solid var\(--borde-foco\)/);
    expect(regla('.opcion')).toMatch(/min-height:\s*var\(--tamano-area-tactil\)/);
    expect(css).not.toMatch(/#[0-9a-f]{3,6}\b/i);
  });
});
