// Junta las páginas: decide cuál mostrar según la ruta y el consentimiento (US-10).
import { Button } from './components/ui/Button.jsx';
import { TopBar } from './components/ui/TopBar.jsx';
import { useConsentimiento } from './features/privacidad/useConsentimiento.js';
import { navegar, useRuta } from './hooks/useRuta.js';
import { ConsentPage } from './pages/ConsentPage.jsx';
import { AlertsSetupPage } from './pages/AlertsSetupPage.jsx';
import { EventDetailPage } from './pages/EventDetailPage.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { MyAlertsPage } from './pages/MyAlertsPage.jsx';
import { PushTestPage } from './pages/PushTestPage.jsx';
import { ReportPage } from './pages/ReportPage.jsx';
import styles from './App.module.css';

/** Pantalla a la que va la persona justo después de aceptar el aviso. */
export const RUTA_TRAS_CONSENTIMIENTO = '/alertas/activar';

export function App() {
  const ruta = useRuta();
  const consentimiento = useConsentimiento();

  // Herramienta del equipo para verificar el push (#3); no pide ubicación.
  if (ruta === '/prueba-push') return <PushTestPage />;

  if (consentimiento.estado === 'cargando') {
    return (
      <main className={styles.centro}>
        <p role="status">Cargando…</p>
      </main>
    );
  }
  if (consentimiento.estado === 'error') {
    return (
      <>
        <TopBar title="Civic Tech" />
        <main className={styles.centro} role="alert">
          <p>No pudimos conectarnos. Revisa tu conexión e inténtalo de nuevo.</p>
          <Button onClick={consentimiento.reintentar}>Reintentar</Button>
        </main>
      </>
    );
  }
  // Sin consentimiento no se muestra ninguna pantalla que pida GPS o notificaciones.
  if (consentimiento.estado === 'pendiente') {
    return (
      <ConsentPage
        aviso={consentimiento.aviso}
        onDecidir={consentimiento.decidir}
        onAceptado={() => navegar(RUTA_TRAS_CONSENTIMIENTO, { reemplazar: true })}
      />
    );
  }

  if (ruta === '/reportar') return <ReportPage />;
  if (ruta === RUTA_TRAS_CONSENTIMIENTO) return <AlertsSetupPage />;
  if (ruta === '/mis-alertas') return <MyAlertsPage />;
  const detalle = /^\/eventos\/([^/]+)\/?$/.exec(ruta);
  if (detalle) return <EventDetailPage key={detalle[1]} id={decodificar(detalle[1])} />;
  return <HomePage />;
}

function decodificar(segmento) {
  try {
    return decodeURIComponent(segmento);
  } catch {
    return segmento;
  }
}
