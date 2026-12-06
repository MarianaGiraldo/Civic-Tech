import styles from './Button.module.css';

/**
 * Botón del sistema de diseño (Figma "Botón"). `variant`: primario, secundario, peligro o texto.
 * Con `href` se dibuja como enlace (por ejemplo, tel:123), con el mismo aspecto.
 * `block` ocupa todo el ancho. `icon` es un elemento (normalmente <Icon />) que va antes del texto.
 */
export function Button({ variant = 'primario', block = false, icon, href, type = 'button', className, children, ...props }) {
  const clases = [styles.boton, styles[variant], block && styles.bloque, className].filter(Boolean).join(' ');
  const contenido = (
    <>
      {icon}
      {children}
    </>
  );
  if (href) {
    return (
      <a href={href} className={clases} {...props}>
        {contenido}
      </a>
    );
  }
  return (
    <button type={type} className={clases} {...props}>
      {contenido}
    </button>
  );
}
