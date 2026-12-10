// Pantallas 01 (Privacidad) y 02 (Privacidad rechazada) del Figma. US-10.
import { useState } from 'react';
import { Button } from '../components/ui/Button.jsx';
import { Icon } from '../components/ui/Icon.jsx';
import { TopBar } from '../components/ui/TopBar.jsx';
import { AccesibilidadBoton } from '../features/accesibilidad/AccesibilidadBoton.jsx';
import styles from './ConsentPage.module.css';
import layout from './Layout.module.css';

export function ConsentPage({ aviso, onDecidir, onAceptado }) {
  const [rechazado, setRechazado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(false);

  async function decidir(aceptado) {
    setEnviando(true);
    setError(false);
    try {
      await onDecidir(aceptado);
      if (aceptado) onAceptado?.();
      else setRechazado(true);
    } catch {
      setError(true);
    } finally {
      setEnviando(false);
    }
  }

  if (rechazado) {
    return (
      <>
        <TopBar title="Tu decisión cuenta" onBack={() => setRechazado(false)} />
        <main className={styles.contenido}>
          <span className={styles.iconoGrande}>
            <Icon name="candado" size={32} />
          </span>
          <h2 className={styles.titulo}>No activamos Civic Tech</h2>
          <p>Sin tu permiso no usamos tu ubicación ni enviamos alertas. Puedes volver y aceptar cuando quieras.</p>
          <section className={styles.seccion}>
            <h3 className={styles.subtitulo}>¿Hay una emergencia?</h3>
            <p>Comunícate directamente con la línea de emergencias de Bogotá.</p>
          </section>
          <div className={styles.acciones}>
            <Button href="tel:123" variant="peligro" block icon={<Icon name="telefono" />}>
              Llamar al 123
            </Button>
            <Button variant="secundario" block onClick={() => setRechazado(false)}>
              Volver a privacidad
            </Button>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <TopBar title="Civic Tech" actions={<AccesibilidadBoton className={layout.accion} />} />
      <main className={styles.contenido}>
        <h2 className={styles.titulo}>Tu barrio, mejor informado.</h2>
        <p>Entérate de lo que pasa cerca y avisa a tus vecinos sin crear una cuenta.</p>
        <section className={styles.tarjeta} aria-labelledby="titulo-decides">
          <h3 id="titulo-decides" className={styles.subtitulo}>
            Tú decides qué compartes
          </h3>
          <ul className={styles.puntos}>
            <li>
              <Icon name="ubicacion" /> Usamos tu ubicación para mostrar eventos cercanos.
            </li>
            <li>
              <Icon name="candado" /> No mostramos tu ubicación exacta a otros vecinos.
            </li>
            <li>
              <Icon name="campana" /> Una alerta por incidente, a menos de 500 m.
            </li>
            <li>
              <Icon name="basura" /> {aviso.resumen}
            </li>
            <li>
              <Icon name="info" /> Solo informa. No llama a emergencias.
            </li>
          </ul>
        </section>
        {/* Las secciones de la Ley 1581 no están en el Figma: van plegadas para no alargar la pantalla. */}
        <details className={styles.aviso}>
          <summary>Aviso de privacidad completo</summary>
          {aviso.secciones.map((seccion) => (
            <section key={seccion.titulo} className={styles.seccion}>
              <h3 className={styles.subtitulo}>{seccion.titulo}</h3>
              <p>{seccion.texto}</p>
            </section>
          ))}
        </details>
        {error && (
          <p role="alert" className={styles.error}>
            No pudimos guardar tu respuesta. Revisa tu conexión e inténtalo de nuevo.
          </p>
        )}
        <div className={styles.acciones}>
          <Button block onClick={() => decidir(true)} disabled={enviando}>
            Aceptar
          </Button>
          <Button variant="secundario" block onClick={() => decidir(false)} disabled={enviando}>
            Rechazar
          </Button>
        </div>
        <p className={styles.paso}>Paso 1 de 2</p>
      </main>
    </>
  );
}
