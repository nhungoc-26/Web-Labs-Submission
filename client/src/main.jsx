import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { installWebMcpShim } from './dev/webmcpShim.js';
import './index.css';

// Chỉ khi dev và trình duyệt chưa có WebMCP: cài shim để test bằng Agent panel.
// Bản build production loại bỏ đoạn này.
if (import.meta.env.DEV) installWebMcpShim();

// StrictMode mount -> unmount -> mount lại trong dev: cleanup của
// useRealtimeRoom phải đóng socket đầu tiên, nếu không sẽ thấy 2 WS "active".
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
