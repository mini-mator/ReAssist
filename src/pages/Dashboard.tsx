import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Plus, 
  FileText, 
  Trash2, 
  ShieldCheck, 
  FileCheck2, 
  Layers, 
  Sparkles,
  ArrowUpRight,
  Search,
  BookOpen,
  Activity
} from 'lucide-react';
import { getProjects, deleteProject } from '../utils/projectService';
import { Project } from '../types';
import './Dashboard.css';

const SAMPLE_MANUSCRIPTS = [
  {
    title: 'Exosomal miRNA-21 in Diabetic Wound Microenvironments',
    journal: 'Nature Portfolio',
    abstract: 'Extracellular vesicles derived from mesenchymal stem cells accelerate diabetic wound closure by modulating inflammatory cytokines and endothelial cell migration.'
  },
  {
    title: 'Multi-Modal Transformer Architectures for Pre-Clinical Drug Discovery',
    journal: 'IEEE',
    abstract: 'Graph-augmented transformer embeddings predict ligand-target binding affinity with sub-nanomolar precision across diverse kinase libraries.'
  }
];

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [searchFilter, setSearchFilter] = useState<string>('');

  useEffect(() => {
    setProjects(getProjects());
  }, []);

  const createNewProject = () => {
    navigate('/workspace/new');
  };

  const loadSample = (sample: typeof SAMPLE_MANUSCRIPTS[0]) => {
    const newId = crypto.randomUUID();
    const sampleProject: Project = {
      id: newId,
      title: sample.title,
      journal: sample.journal,
      manuscriptText: `${sample.title}\n\nAbstract\n${sample.abstract}\n\n1. Introduction\nChronic diabetic non-healing ulcers remain a primary clinical obstacle in regenerative medicine. Recent findings indicate that cellular communication mediated by extracellular vesicles plays a central role (Fig. 1). However, extensive review studies [1, 2] emphasize the necessity of rigorous empirical validation.\n\nReferences\n[1] Smith et al., Bacterial extracellular vesicles derived from probiotics as a novel therapeutic approach for diabetic foot ulcers. J. Wound Care, 2023.\n[2] Taylor et al., Extracellular vesicles from probiotics modulate wound healing and inflammation in diabetic foot ulcers. Front. Endocrinol., 2022.`,
      aiReport: '',
      checklistUpdates: {},
      customGuideline: null,
      progress: 50,
      updatedAt: Date.now()
    };
    
    // Save to local storage
    const current = getProjects();
    localStorage.setItem('reassist_projects', JSON.stringify([...current, sampleProject]));
    navigate(`/workspace/${newId}`);
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this manuscript audit?')) {
      deleteProject(id);
      setProjects(getProjects());
    }
  };

  const filteredProjects = projects.filter(p => 
    (p.title || '').toLowerCase().includes(searchFilter.toLowerCase()) ||
    (p.journal || '').toLowerCase().includes(searchFilter.toLowerCase())
  );

  const completedAudits = projects.filter(p => p.progress === 100).length;
  const inProgressAudits = projects.filter(p => p.progress < 100).length;

  return (
    <div className="container dashboard-container">
      {/* Institutional Hero Banner */}
      <div className="dashboard-hero glass-panel">
        <div className="hero-content">
          <div className="hero-badge">
            <ShieldCheck size={14} />
            <span>Pre-Submission Integrity Staging</span>
          </div>
          <h1 className="hero-title">
            Institutional Manuscript <span className="text-gradient">Forensic Suite</span>
          </h1>
          <p className="hero-subtitle">
            Zero-hallucination deterministic AST audits, dual-agent deliberative co-auditing, and Europe PMC empirical grounding before peer review.
          </p>

          <div className="hero-actions">
            <button className="btn btn-primary" onClick={createNewProject}>
              <Plus size={18} /> New Manuscript Audit
            </button>
            <button 
              className="btn btn-secondary"
              onClick={() => loadSample(SAMPLE_MANUSCRIPTS[0])}
            >
              <Sparkles size={16} className="text-cyan" /> Load BioMed Sample
            </button>
          </div>
        </div>

        {/* Telemetry Metrics Cards */}
        <div className="hero-metrics-grid">
          <div className="hero-metric-card">
            <div className="metric-icon-wrap blue">
              <FileCheck2 size={18} />
            </div>
            <div className="metric-text">
              <span className="metric-num">{projects.length}</span>
              <span className="metric-label">Total Manuscripts</span>
            </div>
          </div>

          <div className="hero-metric-card">
            <div className="metric-icon-wrap green">
              <ShieldCheck size={18} />
            </div>
            <div className="metric-text">
              <span className="metric-num">{completedAudits}</span>
              <span className="metric-label">Certified Ready</span>
            </div>
          </div>

          <div className="hero-metric-card">
            <div className="metric-icon-wrap amber">
              <Activity size={18} />
            </div>
            <div className="metric-text">
              <span className="metric-num">{inProgressAudits}</span>
              <span className="metric-label">In Staging</span>
            </div>
          </div>

          <div className="hero-metric-card">
            <div className="metric-icon-wrap purple">
              <Layers size={18} />
            </div>
            <div className="metric-text">
              <span className="metric-num">5 AST</span>
              <span className="metric-label">Active Engines</span>
            </div>
          </div>
        </div>
      </div>

      {/* Manuscripts Section */}
      <div className="dashboard-section-header flex-between">
        <div>
          <h2 className="section-title">Your Manuscripts</h2>
          <p className="text-muted text-sm">Active pre-submission staging and certified forensic reports</p>
        </div>

        {projects.length > 0 && (
          <div className="search-box-wrap">
            <Search size={16} className="search-icon" />
            <input 
              type="text" 
              placeholder="Filter by title or journal..." 
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="dashboard-search-input"
            />
          </div>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="empty-state-card glass-panel">
          <div className="empty-icon-wrap">
            <BookOpen size={36} className="text-muted" />
          </div>
          <h3 className="empty-title">No manuscripts in staging yet</h3>
          <p className="empty-desc">
            Start a new audit or load a pre-configured biomedical/AI sample manuscript to evaluate the deterministic desk-reject shield and dual-agent deliberation.
          </p>
          <div className="empty-buttons-group">
            <button className="btn btn-primary" onClick={createNewProject}>
              <Plus size={18} /> Create New Audit
            </button>
            <button className="btn btn-secondary" onClick={() => loadSample(SAMPLE_MANUSCRIPTS[0])}>
              <Sparkles size={16} /> Load BioMed Sample
            </button>
          </div>
        </div>
      ) : (
        <div className="projects-grid">
          {filteredProjects.map((project) => (
            <div 
              key={project.id} 
              className="project-card glass-panel" 
              onClick={() => navigate(`/workspace/${project.id}`)}
            >
              <div className="project-card-header">
                <div className="project-target-badge">
                  <span className="journal-tag">{project.journal || 'Universal Guidelines'}</span>
                </div>
                <div className="project-header-actions">
                  <button 
                    className="delete-card-btn" 
                    onClick={(e) => handleDelete(e, project.id)}
                    title="Delete Audit"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <div className="project-card-body">
                <div className="project-icon-box">
                  <FileText size={22} className="project-file-icon" />
                </div>
                <div className="project-meta-info">
                  <h3 className="project-title" title={project.title || 'Untitled Manuscript'}>
                    {project.title || 'Untitled Manuscript'}
                  </h3>
                  <span className="project-updated-time">
                    Last modified {new Date(project.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>

              <div className="project-card-footer">
                <div className="progress-section">
                  <div className="flex-between text-xs mb-1">
                    <span className="progress-status-label">
                      {project.progress === 100 ? 'Certified Publication-Ready' : project.progress >= 50 ? 'Audit Staging In-Progress' : 'Draft Setup'}
                    </span>
                    <span className="font-mono font-bold">{project.progress}%</span>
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

                <div className="open-workspace-cta">
                  <span>Open Audit</span>
                  <ArrowUpRight size={14} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
