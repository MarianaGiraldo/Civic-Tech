export const json = (status, cuerpo) => Response.json(cuerpo, { status });

/** Lee el cuerpo JSON; si no es JSON válido devuelve un objeto vacío para que la validación responda 422. */
export async function leerJson(request) {
  try {
    const cuerpo = await request.json();
    return cuerpo && typeof cuerpo === 'object' ? cuerpo : {};
  } catch {
    return {};
  }
}

/**
 * Valor del segmento que sigue a `recurso` en la URL del Request: con `/api/v1/eventos/abc/confirmacion`,
 * `parametroDeRuta(request, 'eventos')` devuelve 'abc'. Así se leen los `[id]` igual en local que en Vercel.
 */
export function parametroDeRuta(request, recurso) {
  const segmentos = new URL(request.url).pathname.split('/');
  const indice = segmentos.indexOf(recurso);
  const valor = indice === -1 ? undefined : segmentos[indice + 1];
  if (!valor) return null;
  try {
    return decodeURIComponent(valor);
  } catch {
    return null; // codificación rota (por ejemplo, "%E0"): se trata como si no existiera.
  }
}
