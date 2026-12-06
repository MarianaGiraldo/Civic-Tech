// Aviso de privacidad vigente (US-10, Ley 1581 de 2012). Vive en el código, no en una tabla:
// el modelo de datos no tiene una tabla de avisos y cada consentimiento guarda la versión que vio.
// Cambiar el texto obliga a cambiar la versión, y la PWA vuelve a pedir el consentimiento.

export const AVISO_VIGENTE = {
  version: '2026-12-05',
  // Texto validado con usuarios (CLAUDE.md).
  resumen: 'Guardamos tu zona aproximada y la puedes borrar',
  secciones: [
    {
      titulo: 'Responsable de los datos',
      texto:
        'Universidad Nacional de Colombia, materia Sistemas de la información (equipo del proyecto Civic Tech).',
    },
    {
      titulo: 'Para qué usamos tus datos',
      texto:
        'Usamos la ubicación de tus reportes para mostrarlos en el mapa a los vecinos cercanos. Si activas las alertas, guardamos tu zona redondeada a unos 100 m para avisarte de lo que pasa cerca. No te pedimos nombre, correo ni teléfono, y nadie más ve tu zona.',
    },
    {
      titulo: 'Tus derechos',
      texto:
        'Puedes conocer, actualizar y corregir tus datos, pedir que los borremos y retirar este consentimiento cuando quieras. Tu zona la puedes borrar desde "Mis alertas".',
    },
    {
      titulo: 'Consultas y reclamos',
      texto:
        'Escribe a mgiraldo@unal.edu.co. Respondemos las consultas en máximo 10 días hábiles y los reclamos en máximo 15 días hábiles, como manda la Ley 1581 de 2012.',
    },
  ],
};
