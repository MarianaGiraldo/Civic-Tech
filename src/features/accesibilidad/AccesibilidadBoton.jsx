// Botón "Accesibilidad" y su panel (RNF-10). Pedido después de las pruebas del 9 de diciembre: una persona mayor
// no busca el tamaño de texto en los ajustes del celular, pero sí toca un botón dentro de la app.
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { OpcionSeleccionable } from '../../components/ui/OpcionSeleccionable.jsx';
import { guardarPreferencias, leerPreferencias, TAMANOS } from './preferencias.js';
import styles from './AccesibilidadBoton.module.css';

export function AccesibilidadBoton({ className }) {
  const [abierto, setAbierto] = useState(false);
  const [preferencias, setPreferencias] = useState(leerPreferencias);
  const dialogo = useRef(null);
  const boton = useRef(null);
  const id = useId();

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (abierto && !d.open) {
      if (typeof d.showModal === 'function') d.showModal();
      else d.setAttribute('open', '');
    }
    if (!abierto && d.open) {
      if (typeof d.close === 'function') d.close();
      else d.removeAttribute('open');
    }
  }, [abierto]);

  function cambiar(cambios) {
    const nuevas = { ...preferencias, ...cambios };
    setPreferencias(nuevas);
    guardarPreferencias(nuevas);
  }

  function cerrar() {
    setAbierto(false);
    boton.current?.focus();
  }

  return (
    <>
      <button type="button" ref={boton} className={className} onClick={() => setAbierto(true)} aria-haspopup="dialog">
        <Icon name="accesibilidad" />
        Accesibilidad
      </button>
      <dialog
        ref={dialogo}
        className={styles.panel}
        aria-labelledby={`${id}-titulo`}
        onClose={() => setAbierto(false)}
        onCancel={(e) => {
          e.preventDefault();
          cerrar();
        }}
      >
        {abierto && (
          <div className={styles.contenido}>
            <h2 id={`${id}-titulo`} className={styles.titulo}>
              <Icon name="accesibilidad" size={28} />
              Accesibilidad
            </h2>
            <p>
              La app ya usa el tamaño de letra y el contraste que tengas en los ajustes de tu celular. Aquí puedes
              aumentarlos solo para Civic Tech.
            </p>

            <fieldset className={styles.grupo}>
              <legend className={styles.subtitulo}>Tamaño de la letra</legend>
              <div className={styles.opciones}>
                {TAMANOS.map(({ valor, texto }) => (
                  <OpcionSeleccionable
                    key={valor}
                    layout="compacta"
                    name={`${id}-texto`}
                    value={valor}
                    checked={preferencias.texto === valor}
                    onChange={() => cambiar({ texto: valor })}
                  >
                    {texto}
                  </OpcionSeleccionable>
                ))}
              </div>
              <p className={styles.nota}>“Normal” es el tamaño que tienes en tu celular.</p>
            </fieldset>

            <label className={styles.interruptor}>
              <input
                type="checkbox"
                role="switch"
                checked={preferencias.contraste}
                onChange={(e) => cambiar({ contraste: e.target.checked })}
              />
              <span className={styles.textoInterruptor}>
                <strong>Colores de alto contraste</strong>
                <span>Textos y bordes más oscuros, más fáciles de leer.</span>
              </span>
            </label>

            <Button block onClick={cerrar}>
              Listo
            </Button>
          </div>
        )}
      </dialog>
    </>
  );
}
