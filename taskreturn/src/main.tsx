import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import App from './App';
import { SessionProvider } from './context/SessionContext';
import './styles/index.css';
import './styles/vfx.css';
import './styles/session.css';
import './styles/workspace.css';

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><BrowserRouter><MotionConfig reducedMotion="user"><SessionProvider><App /></SessionProvider></MotionConfig></BrowserRouter></React.StrictMode>);
