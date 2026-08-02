import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { 
  ShieldCheck, 
  Cpu, 
  FolderKanban, 
  ExternalLink,
  Sparkles
} from 'lucide-react';
import Dashboard from './pages/Dashboard';
import ProjectWorkspace from './pages/ProjectWorkspace';
import { getInstalledModels } from './utils/ollamaClient';
import './App.css';

const NavigationBar: React.FC = () => {
  const location = useLocation();
  const [engineStatus, setEngineStatus] = useState<{ online: boolean; modelsCount: number }>({
    online: false,
    modelsCount: 0
  });

  useEffect(() => {
    const checkEngine = async () => {
      try {
        const models = await getInstalledModels();
        setEngineStatus({
          online: models.length > 0,
          modelsCount: models.length
        });
      } catch {
        setEngineStatus({ online: false, modelsCount: 0 });
      }
    };
    checkEngine();
    const interval = setInterval(checkEngine, 10000);
    return () => clearInterval(interval);
  }, []);

  const isWorkspace = location.pathname.startsWith('/workspace');

  return (
    <header className="app-header">
      <div className="container flex-between header-inner">
        {/* Brand & Logo */}
        <Link to="/" className="brand-link">
          <div className="brand-logo-badge">
            <ShieldCheck size={20} className="brand-shield-icon" />
          </div>
          <div className="brand-text-block">
            <div className="brand-row">
              <span className="brand-name">ReAssist</span>
              <span className="brand-pill">ENTERPRISE</span>
            </div>
            <span className="brand-subtext">Manuscript Forensic Intelligence</span>
          </div>
        </Link>

        {/* Global Navigation & Engine Telemetry */}
        <div className="header-right-group">
          {/* Engine Status Pill */}
          <div className={`engine-status-badge ${engineStatus.online ? 'active' : 'offline'}`}>
            <span className="engine-status-dot" />
            <Cpu size={14} />
            <span className="engine-label">
              {engineStatus.online ? `Local Engine Active (${engineStatus.modelsCount} Models)` : 'Local Engine Offline'}
            </span>
          </div>

          <nav className="header-nav">
            <Link 
              to="/" 
              className={`nav-link-item ${!isWorkspace ? 'active' : ''}`}
            >
              <FolderKanban size={15} />
              <span>Manuscripts</span>
            </Link>
            
            <a 
              href="https://github.com/mini-mator/ReAssist" 
              target="_blank" 
              rel="noreferrer" 
              className="nav-link-item external"
              title="GitHub Repository"
            >
              <Sparkles size={14} className="text-cyan" />
              <span>v1.2 Staging</span>
              <ExternalLink size={12} className="text-muted" />
            </a>
          </nav>
        </div>
      </div>
    </header>
  );
};

function App() {
  return (
    <BrowserRouter>
      <div className="app-container">
        <NavigationBar />
        
        <main className="app-main">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/workspace/:projectId" element={<ProjectWorkspace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
