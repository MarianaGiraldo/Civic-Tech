import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/base.css';
import { App } from './App.jsx';
import { PushTestPage } from './pages/PushTestPage.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {location.pathname === '/prueba-push' ? <PushTestPage /> : <App />}
  </StrictMode>,
);
