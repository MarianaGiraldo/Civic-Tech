import { useState } from 'react';

/** Estado del formulario de reporte: categoría, gravedad y los errores que se muestran al tocar Enviar. */
export function useReportForm() {
  const [categoriaId, setCategoriaId] = useState(null);
  const [gravedad, setGravedad] = useState(null);
  const [errores, setErrores] = useState({});

  function elegirCategoria(id) {
    setCategoriaId(id);
    setErrores((e) => ({ ...e, categoria: undefined }));
  }

  function elegirGravedad(valor) {
    setGravedad(valor);
    setErrores((e) => ({ ...e, gravedad: undefined }));
  }

  /** Marca lo que falta. Devuelve true si se puede enviar. */
  function validar() {
    const nuevos = {
      categoria: categoriaId ? undefined : 'Elige qué pasa',
      gravedad: gravedad ? undefined : 'Elige la gravedad para enviar',
    };
    setErrores(nuevos);
    return !nuevos.categoria && !nuevos.gravedad;
  }

  return { categoriaId, gravedad, errores, elegirCategoria, elegirGravedad, validar };
}
