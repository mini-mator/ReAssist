import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Plus, 
  FileText, 
  Trash2, 
  ArrowUpRight,
  Search,
  BookOpen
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
    navigate(`/workspace/${newId}`, { state: { initialProject: sampleProject } });
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (window.confirm('Delete this manuscript audit?')) {
      deleteProject(id);
      setProjects(getProjects());
    }
  };

  const filteredProjects = projects.filter(p => 
    (p.title || '').toLowerCase().includes(searchFilter.toLowerCase()) ||
    (p.journal || '').toLowerCase().includes(searchFilter.toLowerCase())
  );

  const completedAudits = projects.filter(p => p.progress === 100).length;

  return (
    <div className="container dashboard-container">
      {/* Clean Header Bar */}
      <div className="dashboard-intro-bar">
        <div>
          <h1 className="dashboard-title">Manuscripts</h1>
          <p className="dashboard-subtext">
            Deterministic AST pre-screening, dual-agent deliberation, and primary literature verification.
          </p>
        </div>

        <div className="dashboard-actions-group">
          <button 
            className="btn btn-secondary"
            onClick={() => loadSample(SAMPLE_MANUSCRIPTS[0])}
          >
            Load Sample
          </button>
          <button className="btn btn-primary" onClick={createNewProject}>
            <Plus size={15} /> New Audit
          </button>
        </div>
      </div>

      {/* Hairline Telemetry Strip */}
      <div className="telemetry-strip">
        <div className="telemetry-item">
          <span className="telemetry-label">Total Audits</span>
          <span className="telemetry-value">{projects.length}</span>
        </div>
        <div className="telemetry-item">
          <span className="telemetry-label">Certified Ready</span>
          <span className="telemetry-value text-success">{completedAudits}</span>
        </div>
        <div className="telemetry-item">
          <span className="telemetry-label">In Staging</span>
          <span className="telemetry-value">{projects.length - completedAudits}</span>
        </div>
        <div className="telemetry-item">
          <span className="telemetry-label">AST Engines</span>
          <span className="telemetry-value">5 Active</span>
        </div>
      </div>

      {/* Search & Filter Row */}
      {projects.length > 0 && (
        <div className="filter-row">
          <div className="search-box-wrap">
            <Search size={14} className="search-icon" />
            <input 
              type="text" 
              placeholder="Filter manuscripts..." 
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="dashboard-search-input"
            />
          </div>
        </div>
      )}

      {/* Projects List / Grid */}
      {projects.length === 0 ? (
        <div className="empty-state-card glass-panel">
          <BookOpen size={28} className="text-muted mb-2" />
          <h3 className="empty-title">No manuscripts in workspace</h3>
          <p className="empty-desc">
            Upload a paper or load a sample benchmark to start a deterministic integrity audit.
          </p>
          <div className="empty-buttons-group">
            <button className="btn btn-primary" onClick={createNewProject}>
              <Plus size={15} /> Start Audit
            </button>
            <button className="btn btn-secondary" onClick={() => loadSample(SAMPLE_MANUSCRIPTS[0])}>
              Load Sample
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
              <div className="project-card-top">
                <span className="journal-tag">{project.journal || 'Universal'}</span>
                <button 
                  className="delete-card-btn" 
                  onClick={(e) => handleDelete(e, project.id)}
                  title="Delete"
                >
                  <Trash2 size={13} />
                </button>
              </div>

              <div className="project-card-main">
                <FileText size={16} className="text-muted" />
                <h3 className="project-title" title={project.title || 'Untitled'}>
                  {project.title || 'Untitled Manuscript'}
                </h3>
              </div>

              <div className="project-card-bottom">
                <div className="project-meta">
                  <span className="project-date">
                    {new Date(project.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </span>
                  <span className="project-progress-tag">
                    {project.progress === 100 ? 'Ready' : `${project.progress}%`}
                  </span>
                </div>
                <div className="open-arrow">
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
