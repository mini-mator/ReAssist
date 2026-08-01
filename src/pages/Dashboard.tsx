import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, FileText, ChevronRight, Trash2 } from 'lucide-react';
import { getProjects, deleteProject } from '../utils/projectService';
import { Project } from '../types';
import './Dashboard.css';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    setProjects(getProjects());
  }, []);

  const createNewProject = () => {
    navigate('/workspace/new');
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this project?')) {
      deleteProject(id);
      setProjects(getProjects());
    }
  };

  return (
    <div className="container dashboard-container">
      <div className="dashboard-header flex-between">
        <div>
          <h2>Your Manuscripts</h2>
          <p className="text-muted">Manage and prepare your submissions</p>
        </div>
        <button className="btn btn-primary" onClick={createNewProject}>
          <Plus size={18} /> New Project
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="glass-panel p-8 text-center" style={{ marginTop: '2rem' }}>
          <h3 className="mb-2">No projects yet</h3>
          <p className="text-muted mb-4">Create your first manuscript project to get started.</p>
          <button className="btn btn-primary" onClick={createNewProject}>
            <Plus size={18} /> Create Project
          </button>
        </div>
      ) : (
        <div className="projects-grid">
          {projects.map((project) => (
            <div key={project.id} className="project-card glass-panel" onClick={() => navigate(`/workspace/${project.id}`)}>
              <div className="project-icon">
                <FileText size={24} className="text-gradient" />
              </div>
              <div className="project-info">
                <h3>{project.title || 'Untitled Project'}</h3>
                <p className="text-sm text-muted">Target: {project.journal || 'Unselected'}</p>
                
                <div className="progress-container">
                  <div className="flex-between text-sm">
                    <span>{project.progress === 100 ? 'Ready for Review' : 'In Progress'}</span>
                    <span>{project.progress}%</span>
                  </div>
                  <div className="progress-bar-bg">
                    <div 
                      className="progress-bar-fill" 
                      style={{ 
                        width: `${project.progress}%`,
                        background: project.progress === 100 ? 'var(--status-success)' : 'var(--accent-gradient)'
                      }} 
                    />
                  </div>
                </div>
              </div>
              <div className="project-actions" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                <button 
                  className="icon-btn text-muted hover-error" 
                  onClick={(e) => handleDelete(e, project.id)}
                  title="Delete Project"
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '0.25rem' }}
                >
                  <Trash2 size={18} />
                </button>
                <ChevronRight className="text-muted" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
