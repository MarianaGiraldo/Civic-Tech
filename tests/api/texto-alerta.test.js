import { describe, expect, it } from 'vitest';
import { distanciaLegible, textoAlerta } from '../../api/_lib/texto-alerta.js';

const CATEGORIAS = [
  ['accidente_transito', 'Accidente de tránsito', 'Accidente de tránsito'],
  ['seguridad', 'Seguridad', 'Incidente de seguridad'],
  ['infraestructura', 'Infraestructura', 'Incidente de infraestructura'],
  ['emergencia_medica', 'Emergencia médica', 'Emergencia médica'],
  ['incendio', 'Incendio', 'Incendio'],
];
const GRAVEDADES = [['BAJA', 'baja'], ['MEDIA', 'media'], ['ALTA', 'alta']];

describe('texto de la alerta push', () => {
  describe.each(CATEGORIAS)('%s', (codigo, nombreCategoria, enAlerta) => {
    it.each(GRAVEDADES)('gravedad %s en palabras, categoría como evento y cuerpo corto', (gravedad, palabra) => {
      const { titulo, cuerpo } = textoAlerta({ categoria: codigo, nombreCategoria, gravedad, distanciaM: 70 });
      expect(titulo).toBe(`${enAlerta} a 70 m`);
      expect(cuerpo).toBe(`Gravedad ${palabra}. Reporte nuevo cerca de tu zona. Toca para ver el detalle.`);
      expect(cuerpo.length).toBeLessThanOrEqual(100);
    });
  });

  it('usa el nombre de la base si llega una categoría sin texto propio', () => {
    expect(textoAlerta({ categoria: 'otra', nombreCategoria: 'Otra', gravedad: 'BAJA', distanciaM: 5 }).titulo).toBe('Otra a 5 m');
  });

  it.each([
    [0.4, '1 m'], [4.6, '5 m'], [73, '70 m'], [733, '730 m'], [994, '990 m'],
    [996, '1 km'], [1000, '1 km'], [1240, '1,2 km'], [2960, '3 km'],
  ])('distancia %s m se lee "%s"', (metros, texto) => {
    expect(distanciaLegible(metros)).toBe(texto);
  });
});
