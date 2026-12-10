// Reportar con 3 toques (US-01): categoría, gravedad y Enviar. La ubicación sale del GPS (US-02).
import { useEffect, useState } from 'react';
import { obtenerCategorias } from '../api/categorias.js';
import { enviarReporte } from '../api/reportes.js';
import { Button } from '../components/ui/Button.jsx';
import { Icon } from '../components/ui/Icon.jsx';
import { Notice } from '../components/ui/Notice.jsx';
import { TopBar } from '../components/ui/TopBar.jsx';
import { CategoryPicker } from '../features/reportes/CategoryPicker.jsx';
import { debeMostrarAviso123, EmergencyCallNotice } from '../features/reportes/EmergencyCallNotice.jsx';
import { LocationStatus, PRECISION_MAXIMA_M } from '../features/reportes/LocationStatus.jsx';
import { ReportConfirmation } from '../features/reportes/ReportConfirmation.jsx';
import { SeverityPicker } from '../features/reportes/SeverityPicker.jsx';
import { useReportForm } from '../features/reportes/useReportForm.js';
import { useGeolocation } from '../hooks/useGeolocation.js';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';
import { navegar } from '../hooks/useRuta.js';
import styles from './ReportPage.module.css';

const ERRORES_DEL_SERVIDOR = {
  429: 'Ya enviaste 5 reportes en los últimos 10 minutos. Espera unos minutos antes de enviar otro.',
  403: 'Primero tienes que aceptar el aviso de privacidad.',
};

export function ReportPage() {
  const enLinea = useOnlineStatus();
  const formulario = useReportForm();
  const gps = useGeolocation();
  const [categorias, setCategorias] = useState(null);
  const [envio, setEnvio] = useState({ estado: 'editando' });
  const [marcado, setMarcado] = useState(null);
  const [faltaUbicacion, setFaltaUbicacion] = useState(false);

  useEffect(() => {
    obtenerCategorias()
      .then(setCategorias)
      .catch(() => setCategorias([]));
  }, []);

  useEffect(() => {
    if (envio.estado === 'enviado') document.getElementById('titulo-confirmacion')?.focus();
  }, [envio.estado]);

  const ubicacion = calcularUbicacion(gps, marcado);

  function marcar(punto) {
    // Con GPS impreciso, si la persona no movió el mapa el punto sigue siendo el del GPS.
    const movido = gps.estado !== 'listo' || distanciaAproximadaM(punto, gps.posicion) > 1;
    setMarcado({ ...punto, manual: movido });
    setFaltaUbicacion(false);
  }

  async function enviar(evento) {
    evento?.preventDefault();
    if (envio.estado === 'enviando') return;
    const completo = formulario.validar();
    setFaltaUbicacion(!ubicacion);
    if (!completo) {
      // Prueba del 9 de diciembre (P5, baja visión): tocó Enviar sin categoría y el error quedó arriba, fuera de la
      // pantalla. Se lleva la vista y el foco a la primera opción que falta.
      const nombre = formulario.categoriaId ? 'gravedad' : 'categoria';
      const primera = document.querySelector(`input[name="${nombre}"]`);
      primera?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
      primera?.focus({ preventScroll: true });
      return;
    }
    if (!ubicacion) return;
    // Pantalla 15: sin conexión no se intenta. No hay cola (US-14 está fuera del MVP).
    // Al reintentar desde la pantalla 15 se conserva esa pantalla mientras se envía: si no, parpadea el formulario.
    const reintentos = envio.estado === 'sin-conexion' ? (envio.reintentos ?? 0) + 1 : 0;
    const desdeSinConexion = envio.estado === 'sin-conexion';
    if (!enLinea) return setEnvio({ estado: 'sin-conexion', reintentos });
    setEnvio({ estado: 'enviando', desdeSinConexion, reintentos, mensaje: envio.mensaje });
    try {
      const resultado = await enviarReporte({
        categoria_id: formulario.categoriaId,
        gravedad: formulario.gravedad,
        ...ubicacion,
      });
      setEnvio({ estado: 'enviado', resultado });
    } catch (error) {
      // Un fallo de red no trae código HTTP: es la misma pantalla 15.
      if (error.status === undefined) return setEnvio({ estado: 'sin-conexion', reintentos });
      setEnvio({
        estado: 'error',
        mensaje: ERRORES_DEL_SERVIDOR[error.status] ?? 'No pudimos enviar el reporte. Inténtalo de nuevo.',
      });
    }
  }

  const volver = () => navegar('/');

  const enviandoDesdeSinConexion = envio.estado === 'enviando' && envio.desdeSinConexion;
  if (envio.estado === 'sin-conexion' || enviandoDesdeSinConexion) {
    // Pantalla 15. La selección sigue en memoria mientras la persona no salga de la página.
    return (
      <>
        <TopBar title="Sin conexión" onBack={() => setEnvio({ estado: 'editando' })} />
        <main className={`${styles.contenido} ${styles.pantalla}`}>
          {/* El contenedor anuncia el error al aparecer; el título sigue siendo un encabezado. */}
          <div role="alert" className={styles.mensaje}>
            <span className={styles.iconoGrande}>
              <Icon name="sin-conexion" size={32} />
            </span>
            <h2 className={styles.titulo}>Tu reporte no se ha enviado</h2>
            <p>Revisa tus datos o el wifi. Conservamos tu selección mientras sigues aquí; no hemos avisado a nadie.</p>
          </div>
          {/* Sin esto, reintentar sin señal parece que no hizo nada. */}
          <p role="status" className={styles.estadoReintento}>
            {enviandoDesdeSinConexion
              ? 'Enviando…'
              : envio.reintentos > 0
                ? 'Seguimos sin conexión. Inténtalo de nuevo cuando vuelva la señal.'
                : ''}
          </p>
          <div className={styles.acciones}>
            <Button block onClick={() => enviar()} disabled={enviandoDesdeSinConexion}>
              Reintentar envío
            </Button>
            <Button block variant="secundario" onClick={() => setEnvio({ estado: 'editando' })}>
              Volver al reporte
            </Button>
          </div>
          {/* Antes había un aviso rojo que repetía este botón; queda solo la frase del Figma junto al botón. */}
          <div className={styles.emergencia}>
            <p>Si hay una emergencia, llama al 123.</p>
            <Button href="tel:123" variant="peligro" block icon={<Icon name="telefono" />}>
              Llamar al 123
            </Button>
          </div>
        </main>
      </>
    );
  }

  if (envio.estado === 'enviado') {
    return (
      <>
        <TopBar title="Reporte recibido" />
        <main className={styles.contenido}>
          <ReportConfirmation resultado={envio.resultado} onVolver={volver} />
        </main>
      </>
    );
  }

  return (
    <>
      <TopBar title="Reportar" onBack={volver} />
      <main className={styles.contenido}>
        <form className={styles.formulario} onSubmit={enviar} noValidate>
          {categorias === null ? (
            <p role="status">Cargando categorías…</p>
          ) : (
            <CategoryPicker
              categorias={categorias}
              value={formulario.categoriaId}
              onChange={formulario.elegirCategoria}
              error={formulario.errores.categoria}
            />
          )}
          <SeverityPicker value={formulario.gravedad} onChange={formulario.elegirGravedad} error={formulario.errores.gravedad} />
          <EmergencyCallNotice
            visible={debeMostrarAviso123(
              categorias?.find((c) => c.id === formulario.categoriaId),
              formulario.gravedad,
            )}
          />
          <LocationStatus
            gps={gps}
            marcado={marcado}
            onMarcar={marcar}
            onCambiar={() => setMarcado(null)}
            error={faltaUbicacion}
          />
          {faltaUbicacion && gps.estado === 'buscando' && (
            <p role="alert" className={styles.aviso}>
              Espera un momento: todavía estamos buscando tu ubicación.
            </p>
          )}
          {(envio.estado === 'error' || (envio.estado === 'enviando' && envio.mensaje)) && (
            <Notice variant="peligro" role="alert">
              <p>{envio.mensaje}</p>
            </Notice>
          )}
          <Button type="submit" block disabled={envio.estado === 'enviando'}>
            {envio.estado === 'enviando' ? 'Enviando…' : 'Enviar'}
          </Button>
        </form>
      </main>
    </>
  );
}

/**
 * Ubicación que se envía, o null si todavía falta. GPS preciso: el punto del GPS. GPS impreciso:
 * el punto confirmado en el mapa. Sin GPS: el punto marcado a mano (punto_manual = true).
 */
function calcularUbicacion(gps, marcado) {
  if (marcado) {
    return {
      lat: marcado.lat,
      lon: marcado.lon,
      precision_m: marcado.manual ? null : gps.posicion.precision,
      punto_manual: marcado.manual,
    };
  }
  if (gps.estado === 'listo' && gps.posicion.precision <= PRECISION_MAXIMA_M) {
    return { lat: gps.posicion.lat, lon: gps.posicion.lon, precision_m: gps.posicion.precision, punto_manual: false };
  }
  return null;
}

/** Distancia aproximada en metros, suficiente para saber si el mapa se movió. */
function distanciaAproximadaM(a, b) {
  const dLat = (a.lat - b.lat) * 111_320;
  const dLon = (a.lon - b.lon) * 111_320 * Math.cos((a.lat * Math.PI) / 180);
  return Math.hypot(dLat, dLon);
}
