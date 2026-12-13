import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.tsx';
import { isOfflineModeEnabled } from './config/features';
import './styles/index.css';
import './styles/kinh-dich-vip.css';

if (
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  isOfflineModeEnabled() &&
  import.meta.env.PROD
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Service Worker unavailable (e.g. non-secure dev context)
    });
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
