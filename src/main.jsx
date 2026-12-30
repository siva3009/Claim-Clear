import '@fontsource-variable/anek-latin';
import './styles/tokens.css';
import './styles/app.css';
import { createRoot } from 'react-dom/client';
import { HashRouter, MemoryRouter } from 'react-router-dom';
import { Store } from './lib/store.jsx';
import App from './App.jsx';

// Hash addresses (/#/app) work on any host without server rules.
// The one-file build keeps its address in memory, so it also works inside a frame.
const Router = import.meta.env.MODE === 'single' ? MemoryRouter : HashRouter;
createRoot(document.getElementById('root')).render(<Router><Store><App /></Store></Router>);
