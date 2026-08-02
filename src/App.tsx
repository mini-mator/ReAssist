import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { 
  ShieldCheck, 
  Cpu, 
  ExternalLink
} from 'lucide-react';
import Dashboard from './pages/Dashboard';
import ProjectWorkspace from './pages/ProjectWorkspace';
import { checkOllamaStatus } from './utils/ollamaClient';
import './App.css';

const App: React.FC = () => {
  const [engineStatus, setEngineStatus] = useState<'online' | 'offline' | 'checking'>('checking');

  useEffect(() => {
    const checkEngine = async () => {
      try {
        const isOnline = await checkOllamaStatus();
        setEngineStatus(isOnline ? 'online' : 'offline');
      } catch {
        setEngineStatus('offline');
      }
    };
    checkEngine();
    const interval = setInterval(checkEngine, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <BrowserRouter>
      <div className="app-container">
        {/* Minimalist 48px Header */}
        <header className="app-header">
          <div className="container header-inner">
            <Link to="/" className="brand-link">
              <ShieldCheck size={18} className="brand-shield-icon" />
              <span className="brand-name">ReAssist</span>
              <span className="brand-tag">v1.0</span>
            </Link>

            <div className="header-right-group">
              <div className="engine-telemetry-badge" title="Local Ollama Inference Engine Status">
                <span className={`status-dot ${engineStatus}`} />
                <Cpu size={12} className="text-muted" />
                <span>{engineStatus === 'online' ? 'Ollama 11434' : engineStatus === 'offline' ? 'Offline' : 'Connecting'}</span>
              </div>

              <a 
                href="https://github.com/mini-mator/ReAssist" 
                target="_blank" 
                rel="noreferrer" 
                className="nav-repo-link"
              >
                <span>GitHub</span>
                <ExternalLink size={12} />
              </a>
            </div>
          </div>
        </header>

        {/* Dynamic Route View */}
        <main className="app-main">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/workspace/:projectId" element={<ProjectWorkspace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
};

export default App;
