// Inicio provisional del esqueleto (#2): lista las categorías. Se reemplaza por el mapa y la lista en US-17 (#7).
import { useEffect, useState } from 'react';
import { obtenerCategorias } from '../api/categorias.js';
import { Button } from '../components/ui/Button.jsx';
import { TopBar } from '../components/ui/TopBar.jsx';
import { navegar } from '../hooks/useRuta.js';
import styles from './HomePage.module.css';

export function HomePage() {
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
        <Button block onClick={() => navegar('/reportar')}>
          Reportar un incidente
        </Button>
        {estado.tipo === 'cargando' && <p role="status">Cargando…</p>}
        {estado.tipo === 'error' && (
          <div role="alert" className={styles.error}>
            <p>No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo.</p>
            <Button onClick={() => setIntento((n) => n + 1)}>Reintentar</Button>
          </div>
        )}
        {estado.tipo === 'listo' && (
          <section>
            {/* Lista informativa, no se puede tocar: sin aspecto de tarjeta ni de botón. */}
            <h2 className={styles.subtitulo}>Categorías</h2>
            <ul className={styles.lista}>
              {estado.categorias.map((categoria) => (
                <li key={categoria.id} className={styles.categoria}>
                  {categoria.nombre}
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </>
  );
}
