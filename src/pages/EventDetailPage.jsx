// Detalle del evento (pantallas 10, 17 y 18; D2 en escritorio). Se abre también desde una alerta.
import { useCallback, useEffect, useState } from 'react';
import { confirmarEvento, obtenerEvento } from '../api/eventos.js';
import { Button } from '../components/ui/Button.jsx';
import { Notice } from '../components/ui/Notice.jsx';
import { TopBar } from '../components/ui/TopBar.jsx';
import { EventConfirmation } from '../features/eventos/EventConfirmation.jsx';
import { EventDetail } from '../features/eventos/EventDetail.jsx';
import { EventMap } from '../features/eventos/EventMap.jsx';
import { navegar } from '../hooks/useRuta.js';
import layout from './Layout.module.css';

export function EventDetailPage({ id }) {
  const [estado, setEstado] = useState({ tipo: 'cargando' });
  const [confirmando, setConfirmando] = useState(false);
  const [errorConfirmacion, setErrorConfirmacion] = useState(null);

  const cargar = useCallback(() => {
    setEstado({ tipo: 'cargando' });
    return obtenerEvento(id)
      .then((evento) => setEstado({ tipo: 'listo', evento }))
      .catch((error) => setEstado({ tipo: error.status === 404 ? 'no-existe' : 'error' }));
  }, [id]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  async function confirmar(tipo) {
    setConfirmando(true);
    setErrorConfirmacion(null);
    try {
      const { estado: nuevoEstado, contador, vence_en, mi_confirmacion } = await confirmarEvento(id, tipo);
      // Su "Ya no está" fue el segundo y el evento venció: se recarga para mostrar el motivo.
      if (nuevoEstado !== 'ACTIVO') return await cargar();
      setEstado((e) => ({ tipo: 'listo', evento: { ...e.evento, estado: nuevoEstado, contador, vence_en, mi_confirmacion } }));
    } catch (error) {
      if (error.status === 410) await cargar(); // ya venció: se muestra como vencido.
      else if (error.status === 403) setErrorConfirmacion('Primero tienes que aceptar el aviso de privacidad.');
      else setErrorConfirmacion('No pudimos guardar tu respuesta. Inténtalo de nuevo.');
    } finally {
      setConfirmando(false);
    }
  }

  const volver = () => (window.history.length > 1 ? window.history.back() : navegar('/'));
  const evento = estado.tipo === 'listo' ? estado.evento : null;

  return (
    <div className={layout.pagina}>
      <TopBar title="Detalle del evento" onBack={volver} />
      <div className={layout.cuerpo}>
        <div className={layout.mapa}>
          {evento && <EventMap center={evento} eventos={evento.estado === 'ACTIVO' ? [evento] : []} selectedId={evento.id} label="Mapa del evento" />}
        </div>
        <main className={layout.panel}>
          {estado.tipo === 'cargando' && <p role="status">Cargando…</p>}
          {estado.tipo === 'no-existe' && (
            <Notice variant="info" title="Este evento no existe">
              <p>Puede que el enlace esté mal escrito.</p>
            </Notice>
          )}
          {estado.tipo === 'error' && (
            <Notice variant="peligro" role="alert">
              <p>No pudimos cargar el evento. Revisa tu conexión.</p>
              <Button variant="secundario" onClick={cargar}>
                Reintentar
              </Button>
            </Notice>
          )}
          {evento && (
            <EventDetail evento={evento}>
              {evento.estado === 'ACTIVO' && (
                <EventConfirmation miConfirmacion={evento.mi_confirmacion} enviando={confirmando} onConfirmar={confirmar} />
              )}
              {errorConfirmacion && (
                <Notice variant="peligro" role="alert">
                  <p>{errorConfirmacion}</p>
                </Notice>
              )}
            </EventDetail>
          )}
          {estado.tipo !== 'cargando' && (
            <Button variant="texto" onClick={() => navegar('/')}>
              Ver todos los eventos cerca
            </Button>
          )}
        </main>
      </div>
    </div>
  );
}
