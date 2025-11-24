import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Suprimir avisos específicos do React/Quill
const suppressedWarnings = [
  'Warning: findDOMNode is deprecated',
  "Listener added for a 'DOMNodeInserted' mutation event",
  "addRange(): The given range isn't in document",
  'DOMNodeInserted',
  '[Deprecation]',
  'react-quill',
  'Quill',
];

const originalWarn = console.warn;
const originalError = console.error;

createRoot(document.getElementById('root')!).render(<App />);
