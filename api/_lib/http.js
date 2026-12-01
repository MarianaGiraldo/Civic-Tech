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
