// Pantalla provisional del esqueleto (#2): obtiene el token del dispositivo y lista las categorías.
// Se reemplaza por las páginas reales a partir del #4.
import { useEffect, useState } from 'react';
import { obtenerCategorias } from './api/categorias.js';
import { Button } from './components/ui/Button.jsx';
import { TopBar } from './components/ui/TopBar.jsx';
import styles from './App.module.css';

export function App() {
  const [estado, setEstado] = useState({ tipo: 'cargando' });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    setEstado({ tipo: 'cargando' });
    obtenerCategorias()
      .then((categorias) => vigente && setEstado({ tipo: 'listo', categorias }))
      .catch(() => vigente && setEstado({ tipo: 'error' }));
    return () => {
      vigente = false;
    };
  }, [intento]);

  return (
    <>
      <TopBar title="Civic Tech" />
      <main className={styles.contenido}>
        {estado.tipo === 'cargando' && <p role="status">Cargando…</p>}
        {estado.tipo === 'error' && (
          <div role="alert" className={styles.error}>
            <p>No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo.</p>
            <Button onClick={() => setIntento((n) => n + 1)}>Reintentar</Button>
          </div>
        )}
        {estado.tipo === 'listo' && (
          <>
            <h2 className={styles.subtitulo}>Categorías</h2>
            <ul className={styles.lista}>
              {estado.categorias.map((categoria) => (
                <li key={categoria.id} className={styles.categoria}>
                  {categoria.nombre}
                </li>
              ))}
            </ul>
          </>
        )}
        {/* Provisional (#3): en iPhone la app instalada abre en "/" y no tiene barra de direcciones. */}
        <a className={styles.enlace} href="/prueba-push">
          Probar notificaciones
        </a>
      </main>
    </>
  );
}
