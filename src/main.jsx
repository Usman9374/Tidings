import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App';
import ErrorBoundary from './components/ErrorBoundary';
// The chrome faces load up front; the letter fonts load on demand (fonts.js).
import '@fontsource/abril-fatface/latin-400.css';
import '@fontsource/libre-franklin/latin-500.css';
import '@fontsource/libre-franklin/latin-600.css';
import '@fontsource/libre-franklin/latin-700.css';
import '@fontsource/pixelify-sans/latin-500.css';
// the lettering on the wall's boards; a browser fetches a face only when it is used
import '@fontsource/urbanist/latin-500.css';
import '@fontsource/urbanist/latin-600.css';
import '@fontsource/poppins/latin-900.css';
import '@fontsource/bagel-fat-one/latin-400.css';
import '@fontsource/hanken-grotesk/latin-500.css';
import '@fontsource/hanken-grotesk/latin-800.css';
import '@fontsource/hanken-grotesk/latin-900.css';
import '@fontsource/space-mono/latin-400.css';
import '@fontsource/berkshire-swash/latin-400.css';
import '@fontsource/oleo-script-swash-caps/latin-700.css';
import '@fontsource/anton/latin-400.css';
import '@fontsource/chelsea-market/latin-400.css';
import '@fontsource/londrina-solid/latin-900.css';
import '@fontsource/dela-gothic-one/latin-400.css';
import '@fontsource/space-grotesk/latin-700.css';
import './styles/tokens.css';
import './styles/app.css';
import './styles/legacy.css';
import './styles/shop.css';
import './styles/frame.css';
import './styles/held.css';
import './styles/pages.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
