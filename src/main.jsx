import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/base.css';
import { App } from './App.jsx';
import { aplicarPreferencias, leerPreferencias } from './features/accesibilidad/preferencias.js';

// Antes de pintar, para que la app no aparezca un momento con la letra normal.
aplicarPreferencias(leerPreferencias());

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
