import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { setupGlobalAudioUnlock } from './lib/audio';
import { initNeutralinoApp } from './neutralinoInit';
import ErrorBoundary from './components/ErrorBoundary';

// Initialize audio unlocking on global user interactions
setupGlobalAudioUnlock();

// Initialize Neutralinojs native integration if running in desktop container
initNeutralinoApp();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);

