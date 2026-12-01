// Pantallas 01 (Privacidad) y 02 (Privacidad rechazada) del Figma. US-10.
import { useState } from 'react';
import { Button } from '../components/ui/Button.jsx';
import { Icon } from '../components/ui/Icon.jsx';
import { Notice } from '../components/ui/Notice.jsx';
import { TopBar } from '../components/ui/TopBar.jsx';
import styles from './ConsentPage.module.css';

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
        <TopBar title="Aviso de privacidad" />
        <main className={styles.contenido}>
          <h2 className={styles.titulo}>Sin tu permiso no podemos mostrarte la app</h2>
          <p>
            Para reportar, ver el mapa o recibir alertas necesitamos usar tu ubicación, y para eso hace falta que aceptes el
            aviso de privacidad.
          </p>
          <p>Si es una emergencia, llama tú al 123.</p>
          <Button href="tel:123" variant="peligro" block icon={<Icon name="telefono" />}>
            Llamar directamente al 123
          </Button>
          <Button variant="secundario" block onClick={() => setRechazado(false)}>
            Volver a leer el aviso
          </Button>
        </main>
      </>
    );
  }

  return (
    <>
      <TopBar title="Aviso de privacidad" />
      <main className={styles.contenido}>
        <Notice variant="info" icon="ubicacion" title={aviso.resumen} />
        {aviso.secciones.map((seccion) => (
          <section key={seccion.titulo} className={styles.seccion}>
            <h2 className={styles.subtitulo}>{seccion.titulo}</h2>
            <p>{seccion.texto}</p>
          </section>
        ))}
        {error && (
          <p role="alert" className={styles.error}>
            No pudimos guardar tu respuesta. Revisa tu conexión e inténtalo de nuevo.
          </p>
        )}
        <div className={styles.acciones}>
          <Button block onClick={() => decidir(true)} disabled={enviando}>
            Acepto
          </Button>
          <Button variant="secundario" block onClick={() => decidir(false)} disabled={enviando}>
            No acepto
          </Button>
        </div>
      </main>
    </>
  );
}
