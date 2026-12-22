import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Sky from './Sky';
import './sky.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Sky />
  </StrictMode>,
);
