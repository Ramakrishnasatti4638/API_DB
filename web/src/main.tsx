import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@syncfusion/ej2-material3-theme/styles/material3.css';
import './styles.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
