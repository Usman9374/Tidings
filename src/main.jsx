import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App';
import ErrorBoundary from './components/ErrorBoundary';
// The chrome faces load up front; the letter fonts load on demand (fonts.js).
import '@fontsource/abril-fatface/latin-400.css';
import '@fontsource/libre-franklin/latin-500.css';
import '@fontsource/libre-franklin/latin-600.css';
import '@fontsource/libre-franklin/latin-700.css';
import './styles/tokens.css';
import './styles/app.css';
import './styles/rich.css';
import './styles/shop.css';
import './styles/frame.css';
import './styles/held.css';
import './styles/pages.css';
import './styles/rooms.css';
import './styles/library.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
