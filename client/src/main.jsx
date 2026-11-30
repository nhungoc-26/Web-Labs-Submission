import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';

// StrictMode mount -> unmount -> mount lại trong dev: cleanup của
// useRealtimeRoom phải đóng socket đầu tiên, nếu không sẽ thấy 2 WS "active".
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
