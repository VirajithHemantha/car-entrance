import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Journey from './Journey';
import './journey.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Journey />
  </StrictMode>,
);
