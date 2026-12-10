import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { installDevShimIfRequested } from './webmcp/devShim.js';
import App from './App.jsx';
import './styles.css';

// Must run before React mounts so useWebMcpTools sees navigator.modelContext.
installDevShimIfRequested();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
