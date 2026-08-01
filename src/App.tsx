
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import ProjectWorkspace from './pages/ProjectWorkspace';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <div className="app-container">
        <header className="app-header glass-panel">
          <div className="container flex-between">
            <h1 className="logo text-gradient">ReAssist</h1>
            <nav>
              <a href="/" className="nav-link">Dashboard</a>
            </nav>
          </div>
        </header>
        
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
